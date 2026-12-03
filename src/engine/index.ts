/**
 * Motor de progresión (fase 1). Código puro, sin React, cubierto por tests.
 *
 * Previsto (DOCUMENTATION.md §4):
 *   - closeImplications(): conjunto efectivo de nodos completados (implies + requires simples)
 *   - nodeStatus(): completed | lost | available | locked, con explicación del motivo
 *   - suggestedRoute(), nextBosses(), endingGuide()
 */
export type NodeStatus = "completed" | "lost" | "available" | "locked";
