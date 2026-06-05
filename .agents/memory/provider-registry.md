---
name: Express provider registry design
description: How providers are registered and how _status field is accessed
---

# Provider Registry Pattern

The `BaseProvider` class has `_status` as `protected`, but `ProviderRegistry` constructor sets it via `p._status = ...` which works because it's in a subclass scope.

The `ProviderRegistry` is a singleton exported as `providerRegistry`.

**Why:** We use runtime status tracking (available/unconfigured/unavailable) rather than a static capability check.

**How to apply:** To add a new provider: extend BaseProvider, implement required methods, add to ProviderRegistry constructor array, set initial `_status` based on `isFree`.
