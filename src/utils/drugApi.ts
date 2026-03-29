// OpenFDA Drug Interaction API utility
// MCP Integration Point: Replace with MCP server for production drug database access

import type { DrugInteraction } from '@/types/medical';

const OPENFDA_BASE = 'https://api.fda.gov/drug';

// Known dangerous interactions for demo purposes
const KNOWN_INTERACTIONS: Record<string, DrugInteraction[]> = {
  warfarin: [
    {
      drug: 'Warfarin',
      interactsWith: 'Aspirin',
      severity: 'dangerous',
      description: 'Concurrent use of warfarin and aspirin significantly increases the risk of gastrointestinal hemorrhage and intracranial bleeding. Monitor INR closely if co-administration is necessary.',
    },
    {
      drug: 'Warfarin',
      interactsWith: 'Metformin',
      severity: 'caution',
      description: 'Metformin may enhance the anticoagulant effect of warfarin. Monitor INR and adjust dose as needed.',
    },
  ],
  amoxicillin: [
    {
      drug: 'Amoxicillin',
      interactsWith: 'Metformin',
      severity: 'safe',
      description: 'No clinically significant interaction expected between amoxicillin and metformin.',
    },
  ],
};

export async function checkDrugInteractions(
  newDrug: string,
  currentMedications: string[]
): Promise<DrugInteraction[]> {
  const drugLower = newDrug.toLowerCase().trim();
  
  // Check known interactions first (for reliable demo)
  if (KNOWN_INTERACTIONS[drugLower]) {
    const relevant = KNOWN_INTERACTIONS[drugLower].filter((interaction) =>
      currentMedications.some((med) =>
        med.toLowerCase().includes(interaction.interactsWith.toLowerCase())
      )
    );
    if (relevant.length > 0) return relevant;
  }

  // Try OpenFDA for additional info
  try {
    const res = await fetch(
      `${OPENFDA_BASE}/label.json?search=drug_interactions:"${encodeURIComponent(newDrug)}"&limit=3`
    );
    if (res.ok) {
      const data = await res.json();
      const results = data.results || [];
      const interactions: DrugInteraction[] = [];

      for (const result of results) {
        const interactionText = (result.drug_interactions || []).join(' ');
        for (const med of currentMedications) {
          const medName = med.replace(/\s*\d+mg$/i, '').trim();
          if (interactionText.toLowerCase().includes(medName.toLowerCase())) {
            interactions.push({
              drug: newDrug,
              interactsWith: medName,
              severity: interactionText.toLowerCase().includes('contraindicated') ||
                        interactionText.toLowerCase().includes('serious') ||
                        interactionText.toLowerCase().includes('hemorrhage')
                ? 'dangerous'
                : 'caution',
              description: interactionText.slice(0, 200) + '...',
            });
          }
        }
      }

      if (interactions.length > 0) return interactions;
    }
  } catch {
    console.warn('OpenFDA query failed, using fallback');
  }

  // Default: no interaction found
  return [{
    drug: newDrug,
    interactsWith: 'Current medications',
    severity: 'safe',
    description: 'No interactions found — manual review recommended.',
  }];
}
