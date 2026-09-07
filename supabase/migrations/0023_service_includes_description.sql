-- =====================================================================
-- Migration 0023: bundle composition field on services
--
-- Lets a clinic describe what a bundle/package service is made of (e.g.
-- "Tercio superior" = "Incluye: Frente, Entrecejo, Patas de gallo"). The
-- AI receptionist (lib/aiReceptionist.ts) shows this in the system prompt
-- so it can recognize when a client asking about several individual
-- zones actually matches a cheaper bundle, and offer that instead of
-- summing the individual prices. Optional — leave null for simple,
-- non-bundle services.
-- =====================================================================

alter table public.services
  add column if not exists includes_description text;
