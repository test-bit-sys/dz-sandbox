# Roadmap

## v0.1.0 (Current Foundation)

- [x] Deterministic core (`VirtualClock`, `SeededRNG`, `ScenarioEngine`, `WebhookDispatcher`, `MemoryStore` + `SqliteStore`)
- [x] Control API (`/__control/*` + OpenAPI 3.1.0) & offline RTL-default AR/FR/EN dashboard with Live Stream and Scenario Matrix
- [x] `mock-chargily` (Chargily Pay v2 surface verified against `@chargily/chargily-pay@2.1.0`, hosted checkout & payment link preview)
- [x] `mock-satim` (SATIM flow structure + fake cards behind `satim.spec.ts`, strict order state machine, awaiting official bank PDF verification)
- [x] `mock-yalidine` (parcel CRUD/validation + virtual-clock lifecycle + full 69 wilayas / 1,541 communes / 70 stopdesk centers dataset)
- [x] `mock-baridimob` (Algérie Poste mobile banking simulator: login, device pairing, SMS OTP, stateful accounts, RIP transfers, bill payments)
- [x] Honest unverified scaffolds (`mock-zrexpress`, `mock-maystro`) returning `501 NOT_IMPLEMENTED_AWAITING_SPEC`
- [x] `@dz-sandbox/client`, Python stdlib client, PHP zero-dependency client, CLI (`start|stop|reset|status|scenario|logs|export|import|record|replay|listen|doctor`), offline docs site, Docker & CI

## v0.2.0 (Spec Hardening & Real Captures)

- [ ] Upgrade `mock-satim` endpoints, `errorCode`, `actionCode`, `respCode`, and `jsonParams` using official SATIM merchant technical guide
- [ ] Record live redacted Chargily Pay v2 test-mode captures to upgrade partial error envelopes & webhook event fixtures
- [ ] Record live redacted Yalidine API v1 captures to verify exact pagination envelopes, center IDs, and whether native push webhooks exist
- [ ] Publish `@dz-sandbox/*` packages to npm and container image to GHCR

## v0.3.0+ (Ecosystem Expansion)

- [ ] Complete courier implementations (`mock-zrexpress`, `mock-maystro`, `mock-ecotrack`) from verified specs/captures — see `docs/adding-a-provider.md`
- [ ] GitHub Action (`setup-dz-sandbox`) for one-line CI checkout/delivery testing in merchant repos
- [ ] Hosted chaos presets (Eid peak traffic bursts, intermittent 3DS timeouts, webhook replay storms)
