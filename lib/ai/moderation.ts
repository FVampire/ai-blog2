import { abortable, requestScope } from "./abort";
import { aiDefaults, aiSettingSchemas } from "./config";
import { createChatModel } from "./model";
import {
  moderationPolicy,
  parseModerationResult,
  ModerationBlockedError,
  ModerationUnavailableError,
  replies,
} from "./moderation-policy";
import { textContent } from "./protocol";

export * from "./moderation-policy";

export const Moderation = {
  async check(
    settings: Record<string, unknown>,
    messages: { role: string; content: string }[],
    signal: AbortSignal,
    classify?: (signal: AbortSignal) => Promise<string>,
  ) {
    const scope = requestScope(
      signal,
      Number(
        settings.ai_moderation_timeout_seconds ??
          aiDefaults.ai_moderation_timeout_seconds,
      ) * 1000,
    );
    try {
      scope.signal.throwIfAborted();
      aiSettingSchemas.ai_moderation_timeout_seconds.parse(
        settings.ai_moderation_timeout_seconds ??
          aiDefaults.ai_moderation_timeout_seconds,
      );
      const content = classify
        ? await abortable(classify(scope.signal), scope.signal)
        : await (async () => {
            const name = aiSettingSchemas.ai_moderation_model.parse(
              settings.ai_moderation_model ?? aiDefaults.ai_moderation_model,
            );
            const model = createChatModel(
              {
                ...settings,
                ai_model: name,
                ai_max_tokens: 256,
                ai_temperature_enabled: false,
              },
              { disableThinking: true },
            );
            const result = await abortable(
              model.invoke(
                [
                  { role: "system", content: moderationPolicy },
                  { role: "user", content: JSON.stringify({ messages }) },
                ],
                { signal: scope.signal },
              ),
              scope.signal,
            );
            return textContent(result.content);
          })();
      const verdict = parseModerationResult(content);
      if (verdict.decision === "block" && verdict.category !== "none")
        throw new ModerationBlockedError(replies[verdict.category]);
    } catch (error) {
      if (error instanceof ModerationBlockedError) throw error;
      throw new ModerationUnavailableError();
    } finally {
      scope.dispose();
    }
  },
};
