# Interactive Code Map 🗺️

A web-based tool that creates interactive node maps of your JavaScript/TypeScript codebase, helping you visualize file dependencies and function relationships.

## Features

✨ **Dual View Modes**
- **File View**: Visualize file imports and dependencies
- **Function View**: See function calls and relationships

🎯 **Layout Options**
- **Full Layout**: View entire codebase at once
- **File-Centered Layout**: Focus on a specific file and its connections

🔍 **Interactive Exploration**
- Zoom and pan controls
- Mini-map for navigation
- Click nodes to see detailed information
- Visual legend for easy understanding

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
# Build the project
npm run build

# Preview production build
npm run preview
```

## How to Use

1. **Upload Your Project**
   - Click or drag-and-drop your project folder onto the upload area
   - The tool will automatically scan for `.js`, `.jsx`, `.ts`, and `.tsx` files
   - Files in `node_modules`, `dist`, `build`, and `.git` are automatically excluded

2. **Choose Your View**
   - Toggle between **Files** and **Functions** view to see different relationship levels
   - Switch between **Full** and **File-Centered** layout modes

3. **Explore the Graph**
   - Use mouse wheel to zoom in/out
   - Click and drag to pan around
   - Click on nodes to see detailed information
   - Use the mini-map for navigation

4. **Focus on Specific Files**
   - Switch to File-Centered mode
   - Select a file from the dropdown
   - See only the connections related to that file

## Technology Stack

- **React** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Flow** - Graph visualization
- **Babel Parser** - AST analysis for code parsing
- **Tailwind CSS** - Styling

## Architecture

```
src/
├── components/       # React components
│   ├── FileUploader.tsx
│   ├── GraphCanvas.tsx
│   ├── ViewControls.tsx
│   ├── FileNode.tsx
│   └── FunctionNode.tsx
├── services/        # Core logic
│   ├── codeParser.ts         # AST parsing
│   ├── dependencyAnalyzer.ts # Dependency analysis
│   └── graphBuilder.ts       # Graph construction
├── types/           # TypeScript types
│   └── graph.ts
└── App.tsx          # Main application
```

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## License

MIT

## Acknowledgments

Built to help developers navigate and understand complex codebases more easily.
