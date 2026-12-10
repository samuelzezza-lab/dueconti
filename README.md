# FARO — AI Control Layer

FARO is an early-stage product concept for controlling actions performed by AI agents through explicit policies, human approvals and an auditable action trail.

## Current release

The public site and interactive console are a **local browser sandbox**. The sandbox demonstrates deterministic policy decisions, approval handling and a local event log. It does not connect to external agents, execute tools, or provide production enforcement.

## Product boundary

A control plane can enforce a decision only when the agent's tool call passes through a gateway or supported adapter controlled by FARO. Agents that bypass that integration are outside the enforcement boundary. The first production milestone must therefore be one narrow, real integration rather than a claim of universal compatibility.

## Run locally

Requires Node.js 22.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run cf:build
npm run preview
```

## Hosting

The existing Cloudflare Worker name remains `fudget`. The current deployment target is Cloudflare Workers using OpenNext. The production domain and DNS are intentionally unchanged.

## Roadmap before a public production launch

1. Select and implement the first supported agent/tool adapter.
2. Add authenticated workspaces and role-based access.
3. Persist versioned policies and approval requests in a tenant-isolated database.
4. Enforce decisions in the gateway before forwarding any tool call.
5. Add immutable audit events, retention/export controls, rate limits and security testing.
6. Verify deployment and production domain end-to-end before announcing availability.
