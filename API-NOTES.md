# 后端接口建议（供开发联调）

## POST /api/fathers-day/draw
服务端根据用户身份校验剩余次数、扣减机会，并在事务中扣减限量库存。

返回示例：
```json
{"type":"physical-ball","short":"ZOUL 匹克球"}
```

`type` 可选：`physical-ball`、`physical-wristband`、`ecard`、`none`。

## POST /api/fathers-day/messages
提交公开表白墙内容。照片字段不要传入公开墙接口。

## GET /api/fathers-day/messages
获取审核通过的公开表白内容。
