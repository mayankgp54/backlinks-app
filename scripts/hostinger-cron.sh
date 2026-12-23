#!/bin/sh
# Hostinger cron helper. Set CRON_SECRET in the website environment first.
curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" "https://zintool.com/api/cron/link-checks"
