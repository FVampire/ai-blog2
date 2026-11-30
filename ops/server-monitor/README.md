# 服务器监控

监控域名首页显示博客首页的检查结果和时间、最近 24 小时的异常访问总量和按小时趋势，以及可按类型筛选的脱敏近期记录。原报告生成器通过 `public-hourly.py` 同步统计完整事件集。近期记录从最近 150 条事件摘录生成，按 15 分钟、固定事件类型和日志可证实的结果合并，只输出时间段、分类、结果和次数。完整仪表盘、原安全观察台和 Fail2ban 快照均在本机入口。采集脚本使用独立的低权限账号，按分钟写入 SQLite 并原子更新快照，网页每 30 秒读取一次。主机指标历史保留 7 天。

当前腾讯云部署使用 `nginx-loopback.conf` 和 `tencent.conf`，在 `mail` 容器的 Nginx 中监听服务器的 `127.0.0.1:19102`，从本机通过 SSH 隧道访问：

```powershell
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:19102:127.0.0.1:19102 ubuntu@monitor-host
```

将 `monitor-host` 替换为服务器地址或 SSH 别名。保持终端打开，在浏览器访问 `http://127.0.0.1:19102/`。原安全观察台位于同一入口的 `/security-report/`。如本机 19102 被占用，可将命令里的第一个端口和浏览器端口改为其他空闲端口。私有快照位于 `/etc/nginx/fvampire.top/ops-dashboard/data/`，公开快照单独存放在 `public-data/status.json`，Nginx 容器只读挂载。公开虚拟主机只允许首页、样式、脚本和公开快照四个路径。

CPU 使用率来自相邻的内核计数差，第一次采集或重启后的第一条采集不会显示 CPU 值。内存使用率以 Linux 的 `MemAvailable` 为准，磁盘使用率为根分区占比。默认只检查本机 443 端口；确认实际端口后可以通过多个 `--check NAME:PORT` 添加博客和数据库等检查。TCP 连接成功不表示应用健康或公网可达。

可通过 `--security-report /实际路径/index.html` 导入现有安全报告。当前适配监控子域名的“可疑来源排行”和“最近事件”两个表。界面支持按 IP、关键词和分类筛选；显示的是报告摘录。采集器和安全报告分别判断时效，报告不可读、格式变化或过期时，不将其解释为没有异常。监控账号只需读取已经脱敏的报告，勿授予原始日志、SSH 凭据或防火墙权限。

## 在其他主机接入与验证

如需直接从浏览器通过 HTTPS 打开受认证保护的 `/ops/`，可采用以下配置。

1. 在 Linux 主机上确认监控子域名使用的 Nginx HTTPS 虚拟主机、原安全报告文件及生成定时器。若已有同名文件或服务，先检查并备份。
2. 使用 `sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin server-monitor` 创建采集账号。创建 `/opt/server-monitor/web`，将 `collect.py` 安装到 `/opt/server-monitor/`，将 `index.html`、`monitor.js` 和 `monitor.css` 安装到 `web/`。这些文件和目录应由 root 管理。安装两个 systemd 单元到 `/etc/systemd/system/`，并按需在服务的 `ExecStart` 加入安全报告路径和端口。
3. 运行 `sudo systemd-analyze verify server-monitor.service server-monitor.timer`、`sudo systemctl daemon-reload` 和 `sudo systemctl start server-monitor.service`。检查退出状态、快照生成时间和权限，再运行 `sudo systemctl enable --now server-monitor.timer`。
4. 使用 `htpasswd` 交互式设置监控账号，确保密码文件仅管理员和 Nginx 服务账号可读。将 `nginx.conf.example` 加入该站点的 HTTPS 配置。先运行 `sudo nginx -t`，通过后才 reload。验证未登录访问 `/ops/` 和 `/ops/snapshot.json` 均为 401；登录后验证页面、静态文件及 JSON 均返回 200，原安全报告仍可打开。
5. 采集两次后确认 CPU 有值；测试安全筛选、时间范围切换、采集停止后的过期提示。恢复采集后确认状态自动更新。若需回滚，撤销 Nginx 新增片段并在配置测试通过后 reload，然后禁用监控 timer；原安全报告的生成方式无需修改。

## 临时封禁

腾讯云主机已启用 Fail2ban 的 `sshd` jail，配置在 `/etc/fail2ban/jail.d/99-server-monitor-sshd.local`。它从 systemd journal 读取 SSH 事件，通过 nftables 封禁 TCP 22。规则为 10 分钟内累计 8 次匹配失败，封禁 15 分钟。管理出口变更时，先更新该配置的 `ignoreip`，运行 `sudo fail2ban-client -t`，再用 `sudo fail2ban-client reload sshd` 应用。可用 `sudo fail2ban-client status sshd` 查看状态。

新版监控的 Fail2ban 面板由 `server-monitor-fail2ban.timer` 每 15 秒生成只读快照，仅通过 SSH 隧道访问。当前 IP 来自运行中的 jail，倒计时来自封禁时间和时长。最近记录取自数据库及当前、上一份动作日志，最多展示 24 小时内的 50 条。只有数据库保留了触发日志时才标记为 SSH 登录失败，其他记录显示原因未知。快照不包含原始日志。

先核实现有 Fail2ban、云防火墙和管理 IP。复用现有 SSH jail，避免两套规则并行。若没有 jail，可以从 `sshd.local.example` 起步：10 分钟内 8 次匹配到的 SSH 认证失败后，封禁 SSH 端口 15 分钟。启用前确认日志后端实际捕获失败、配置 SSH 实际端口，并把回环和稳定的管理出口加入 `ignoreip`，保留另一个管理会话或云控制台。先运行 `sudo fail2ban-client -t`，再 reload 并通过 `sudo fail2ban-client status sshd` 核对。针对误封可用 `sudo fail2ban-client set sshd unbanip <IP>`。

旧报告里的探测、HTTP 路径、端口事件和来源排名只用于调查。启用 HTTP 封禁前，需要确认代理链上的真实客户端地址，验证规则只匹配明确的失败或滥用记录，并核对不会误封反向代理。网页没有操作防火墙的接口。
