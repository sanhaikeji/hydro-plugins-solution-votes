# hydrooj-plugin-solution-votes

HydroOJ 插件：查看**题解**的好评、差评用户名单。

投票数据来自 Hydro 核心的 `document.status` 集合（与题解页面上的赞/踩一致），不另建库表。

## 谁可以查看

| 身份 | 可见 |
| --- | --- |
| 该题解作者 | 是 |
| 拥有「编辑题解」权限的管理员 | 是 |
| 系统管理员（`PRIV_EDIT_SYSTEM`） | 是 |
| 其他用户 | 否（题解页不显示入口，直接访问 URL 会 403） |

## 安装

1. 将本目录放到 Hydro 的 `addon` 路径，或在 `~/.hydro/addon.json` 中加入本包路径。
2. 重启 Hydro（`hydrooj` / `pm2 restart hydro`）。

## 使用

- 在题目 **题解** 页，对有权查看的用户，每条题解的投票区下方会出现 **「查看赞/踩名单」**。
- 或直接访问：`/p/{pid}/solution/{psid}/votes`（`psid` 为题解 ObjectId）。

## 文件说明

| 路径 | 作用 |
| --- | --- |
| `index.ts` | 路由、权限、从 `document.status` 聚合投票用户 |
| `templates/solution_votes.html` | 投票明细页 |
| `frontend/solution_votes.page.ts` | 题解页注入入口链接 |

## 许可

MIT
