/** Shown beside every AI result, so nobody eats a plant or uses a chemical because of a photo. */
export function SafetyNote() {
  return (
    <p role="note" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <strong>This AI answer can be wrong.</strong> Never eat a plant, or give it to a person or pet, because of this result. Before using
      any pesticide or fungicide, confirm the problem with a local plant expert and follow the product label.
    </p>
  );
}
