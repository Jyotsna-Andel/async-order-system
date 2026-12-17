# Runbooks

Step-by-step procedures for operating the system when something goes wrong. Each runbook follows:
**Symptom → How to confirm → Fix → How to verify → Prevention.**

| Runbook                                          | Written in phase | Status   |
| ------------------------------------------------ | ---------------- | -------- |
| DLQ inspection and replay                        | 3 / 5            | ⬜       |
| Outbox lag growing (relay stuck / RabbitMQ down) | 2                | ⬜       |
| Orders stuck in a non-terminal state             | 4                | ⬜       |
| Worker crash loop                                | 3                | ⬜       |
| Redis lost, re-scheduling timeouts               | 4                | ⬜       |
| Resetting local environment                      | 0                | ✅ below |

## Resetting local environment

**Symptom:** schema drift, stale data, or the init SQL didn't run.
**Fix:** `pnpm infra:reset && pnpm infra:up`. This **deletes all local data volumes**.
**Verify:** `docker compose -f infra/docker-compose.yml ps` shows all three services `healthy`;
`docker compose -f infra/docker-compose.yml exec postgres psql -U aos -l` lists the five service databases.
