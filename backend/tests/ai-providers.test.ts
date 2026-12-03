import { describe, it, expect } from 'vitest';
import { isModelFreeTier, VERIFIED_STATIC_MODELS } from '../src/modules/ai/model-registry.service';
import { buildSystemInstruction } from '../src/modules/ai/learning-modes';

describe('AI Model Registry & Free-Tier Verification', () => {
  it('marks verified Gemini Flash models as free-tier eligible', () => {
    expect(isModelFreeTier('gemini', 'gemini-3.8-flash')).toBe(true);
    expect(isModelFreeTier('gemini', 'gemini-3.5-flash-lite')).toBe(true);
  });

  it('does NOT mark paid-only Gemini 4 Carbon as free-tier', () => {
    expect(isModelFreeTier('gemini', 'gemini-4-carbon')).toBe(false);
  });

  it('marks openrouter/free and :free suffix models as free-tier', () => {
    expect(isModelFreeTier('openrouter', 'openrouter/free')).toBe(true);
    expect(isModelFreeTier('openrouter', 'meta-llama/llama-3.3-70b-instruct:free')).toBe(true);
    expect(isModelFreeTier('openrouter', 'anthropic/claude-3.5-sonnet')).toBe(false);
  });

  it('contains verified static model metadata', () => {
    expect(VERIFIED_STATIC_MODELS.length).toBeGreaterThanOrEqual(4);
  });
});

describe('Learning Modes System Instructions', () => {
  it('builds distinct instructions for all 6 learning modes', () => {
    const gate = buildSystemInstruction('gate_tutor');
    const ai = buildSystemInstruction('ai_research');
    const fde = buildSystemInstruction('fde_mentor');
    const sde = buildSystemInstruction('software_dev');
    const sd = buildSystemInstruction('system_design');
    const gen = buildSystemInstruction('general');

    expect(gate).toContain('GATE');
    expect(ai).toContain('LLM Researcher');
    expect(fde).toContain('Forward Deployed Engineer');
    expect(sde).toContain('Software Development Mentor');
    expect(sd).toContain('Mermaid');
    expect(gen).toContain('NEXUS AI');
  });

  it('injects document context when provided', () => {
    const prompt = buildSystemInstruction('general', {
      documentContext: '[Source: notes.pdf, Page 1]\nB+ trees keep data in leaf nodes.',
    });
    expect(prompt).toContain('DOCUMENT CONTEXT');
    expect(prompt).toContain('B+ trees keep data in leaf nodes.');
  });
});
