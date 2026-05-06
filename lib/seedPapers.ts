export const knownHallucinations = [
  {
    pattern: "Chen et al. (2021) demonstrated that WSE-3 achieves 847x speedup",
    reason: "No paper by 'Chen et al. 2021' on WSE-3 speedup exists. This appears to be an LLM hallucination — WSE-3 was announced in 2024, not 2021.",
    suggestion: "Lie (2022) showed that the Cerebras Wafer-Scale Engine provides substantial speedups for deep learning workloads",
    suggestedPaperId: 'p8',
  },
  {
    pattern: "[Kumar & Zhao, 2019]",
    reason: "Citation 'Kumar & Zhao, 2019' not found in any indexed venue. Likely hallucinated.",
    suggestion: "[Merrill & Garland, 2016]",
    suggestedPaperId: 'p2',
  },
  {
    pattern: "doi.org/10.1145/9999999.8888888",
    reason: "DOI does not resolve. This citation is fabricated.",
    suggestion: "doi.org/10.1109/SC.2016.57",
    suggestedPaperId: 'p2',
  },
];

export const knownFormattingErrors = [
  {
    pattern: "Merill and Garland (2016)",
    reason: "Author name misspelled — should be 'Merrill' (two Rs).",
    suggestion: "Merrill and Garland (2016)",
  },
  {
    pattern: "Bell and Garland (2010)",
    reason: "Year incorrect — Bell & Garland's sparse matrix CUDA work was published in 2008, not 2010.",
    suggestion: "Bell and Garland (2008)",
  },
];
