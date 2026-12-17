-- One database per service (ADR-0007). Runs only on the first start of an empty volume;
-- use `pnpm infra:reset` to re-run it.
CREATE DATABASE orders;
CREATE DATABASE payments;
CREATE DATABASE restaurants;
CREATE DATABASE deliveries;
CREATE DATABASE notifications;
