# Project Brief — Async Food Delivery Order System

> **Status:** Approved · **Owner:** Tanvi Jain · **Last updated:** 2026-11-04

## 1. Problem

A food delivery order goes through several independent parties: payment, restaurant, rider.
Any of them can be slow, down, or crash halfway through its work. A naive synchronous
implementation (one HTTP request calling everyone in turn) loses orders, double-charges
customers, or leaves orders stuck forever when one step fails.

This project builds an **asynchronous, event-driven order pipeline** that stays correct
under those failures — and _proves_ it with chaos and load tests.

## 2. Actors

| Actor           | Real-world role                    | In this system                                                           |
| --------------- | ---------------------------------- | ------------------------------------------------------------------------ |
| Customer        | Places and tracks orders           | Next.js storefront                                                       |
| Restaurant      | Accepts/rejects, prepares food     | `restaurant-service` + simulated restaurant bot + restaurant view in web |
| Rider           | Picks up and delivers              | `delivery-service` with a simulated rider pool                           |
| Payment gateway | Authorizes/captures money          | `payment-service` with a fake gateway (configurable failures)            |
| Ops engineer    | Watches health, fixes stuck orders | Ops dashboard in web (timeline, DLQ, replay)                             |

## 3. Goals

1. Model the full order lifecycle with an **orchestrated saga** and compensations (void/refund).
2. **Never lose an order or an event** — transactional outbox in every service.
3. **Never apply a side effect twice** — API idempotency keys + consumer inbox tables.
4. **Handle failures by type** — transient → retry with backoff; permanent → DLQ; time-based → BullMQ timeout jobs.
5. **Make async visible** — per-order event timeline, queue depths, DLQ viewer with replay.
6. **Prove it** — event-flow diagrams + k6 load test while killing workers.

## 4. Non-goals

Real payments, authentication/authorization beyond a stub user, maps/geolocation, mobile apps,
Kubernetes, multi-region. These add effort without teaching anything about reliable messaging.

## 5. Success criteria (acceptance for the whole project)

Measured by the Phase 6 load test: **sustained load for 10 minutes while a random worker is
killed every 30 seconds.**

| #   | Criterion                                                                         | Target                                     |
| --- | --------------------------------------------------------------------------------- | ------------------------------------------ |
| S1  | Lost orders: accepted by API but never reaching a terminal state                  | **0**                                      |
| S2  | Double captures: more than one capture for one order                              | **0**                                      |
| S3  | Duplicate side effects (charges, rider assignments, notifications per order+type) | **0**                                      |
| S4  | Orders reach terminal state (`DELIVERED` / `CANCELLED`) after load stops          | **100% within 15 min**                     |
| S5  | DLQ contents                                                                      | Only deliberately injected poison messages |
| S6  | `POST /orders` p95 latency                                                        | **< 200 ms**                               |
| S7  | Duplicate `POST /orders` with same Idempotency-Key                                | Same response, one order                   |

A reconciliation script verifies S1–S5 directly against the databases.

## 6. Stack

NestJS · PostgreSQL · Redis · RabbitMQ · BullMQ · Next.js · TypeScript · pnpm + Turborepo · k6 · Docker Compose.
See [architecture/overview.md](architecture/overview.md) and the [ADRs](adr/README.md) for why.
