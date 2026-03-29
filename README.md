# Assist Med Chain

A modern medical AI assistant platform that orchestrates multiple specialized AI agents to provide comprehensive clinical support. Assist Med Chain integrates healthcare data standards (FHIR), drug interaction checking, and Claude AI to create an intelligent clinical documentation and decision support system.

## Overview

Assist Med Chain leverages a multi-agent architecture to streamline clinical workflows:

- **Patient Intel Agent** - Retrieves and analyzes patient data from FHIR-compliant healthcare systems
- **Safety Guardian Agent** - Identifies potential drug interactions and safety concerns
- **Ambient Scribe Agent** - Generates structured clinical notes (SOAP format)
- **Action Agent** - Produces actionable recommendations and next steps

These agents work together in a coordinated pipeline to support clinical decision-making and documentation.

## Features

- 🏥 **FHIR Integration** - Seamless connection to healthcare data standards
- 💊 **Drug Interaction Checking** - Real-time safety monitoring for medications
- 📝 **AI-Powered Documentation** - Automated clinical note generation using Claude AI
- 🎯 **Multi-Agent Orchestration** - Coordinated AI agents for comprehensive analysis
- 🔐 **Type-Safe Medical Data** - TypeScript interfaces for FHIR resources
- 🎨 **Modern UI** - Beautiful component library with Shadcn UI and Radix UI
- ⚡ **Fast Development** - Vite-powered development environment

## Tech Stack

- **Frontend Framework**: React 18+ with TypeScript
- **Build Tool**: Vite
- **UI Components**: Shadcn UI (Radix UI primitives)
- **Styling**: Tailwind CSS
- **Animation**: Framer Motion
- **State Management**: TanStack React Query
- **AI Integration**: Claude API
- **Healthcare Standards**: FHIR (Fast Healthcare Interoperability Resources)
- **Testing**: Vitest and Playwright

## Project Structure

```
src/
├── components/           # React components
│   ├── ui/              # Reusable UI components (Shadcn UI)
│   ├── ActionAgent.tsx       # Action-generating agent component
│   ├── PatientIntelAgent.tsx  # Patient data retrieval agent
│   ├── SafetyGuardianAgent.tsx # Drug interaction checking agent
│   ├── AmbientScribeAgent.tsx  # Clinical note generation agent
│   └── ...
├── pages/               # Page components
│   ├── Dashboard.tsx     # Main application interface
│   └── ...
├── utils/               # Utility functions and API clients
│   ├── claudeApi.ts      # Claude AI integration
│   ├── fhirApi.ts        # FHIR API client
│   ├── drugApi.ts        # Drug interaction API
│   └── ...
├── types/               # TypeScript type definitions
│   └── medical.ts        # FHIR and medical data types
├── hooks/               # Custom React hooks
└── lib/                 # Shared utilities and helpers
```

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm or bun package manager

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd assist-med-chain-main
```

2. Install dependencies:
```bash
npm install
# or with bun
bun install
```

3. Set up environment variables:
Create a `.env` file with required API keys:
```
VITE_CLAUDE_API_KEY=your_claude_api_key
VITE_FHIR_BASE_URL=your_fhir_server_url
VITE_DRUG_API_KEY=your_drug_api_key
```

### Development

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Building

Build for production:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:dev` - Build in development mode
- `npm run lint` - Run ESLint
- `npm run test` - Run tests once
- `npm run test:watch` - Run tests in watch mode
- `npm run preview` - Preview production build

## Agent Pipeline

The application implements a coordinated agent pipeline:

1. **Search Patient** - User enters patient ID
2. **Patient Intel Agent** - Fetches comprehensive patient data from FHIR
3. **Safety Guardian Agent** - Analyzes medications for interactions
4. **Ambient Scribe Agent** - Generates SOAP-formatted clinical notes
5. **Action Agent** - Produces recommendations and action items

Each agent displays its status (idle, thinking, complete) and provides structured output for clinical review.

## API Integration

### FHIR API
Retrieves patient clinical data including:
- Demographics
- Active conditions
- Medications
- Allergies
- Clinical history

### Claude API
Powers the intelligent agents:
- Analyzing patient context
- Generating clinical notes
- Extracting actions and recommendations

### Drug Interaction API
Checks for potential medication interactions and safety concerns.

## Data Types

Key TypeScript interfaces for medical data in `src/types/medical.ts`:

- `PatientResource` - FHIR Patient resource
- `ConditionResource` - Clinical conditions
- `MedicationResource` - Medication information
- `PatientContext` - Aggregated patient data
- `SOAPNote` - Structured clinical notes
- `DrugInteraction` - Drug interaction warnings
- `ActionOutputs` - Recommended actions

## Testing

Run the test suite:
```bash
npm run test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Tests are configured with Vitest and include E2E tests with Playwright.

## Contributing

When contributing:
1. Maintain TypeScript type safety
2. Follow ESLint rules (`npm run lint`)
3. Add tests for new features
4. Use Shadcn UI components for consistency
5. Follow FHIR standards for medical data

## License

[Add your license information here]

## Support

For issues, questions, or contributions, please open an issue in the repository.
