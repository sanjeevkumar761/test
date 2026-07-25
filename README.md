# test

This repo now includes a minimal vertical slice for first-run onboarding:
- Backend: Express API with per-user onboarding checklist state persisted server-side
- Activation: user is marked `activated=true` once all 3 onboarding items are completed
- Tests: end-to-end tests verifying the activation behavior
