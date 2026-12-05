// Ambient declarations for non-TS assets and Uniwind imports.
//
// 1. CSS side-effect imports: Uniwind processes .css through Metro
//    (see metro.config.js and global.css); TypeScript only needs to
//    accept the import.
// 2. 'uniwind/components': the package's barrel file is CommonJS
//    (module.exports with lazy getters) and its exports map points the
//    "types" condition at a missing no-types.d.ts, so TypeScript cannot
//    see its members under expo's moduleDetection: "force". Uniwind's
//    components are wrappers around React Native components with the
//    same props plus className-style props, which are added to the
//    React Native prop interfaces by the official augmentation in
//    'uniwind/types' (loaded via tsconfig compilerOptions.types).
//    Re-exporting the React Native types therefore models the real
//    component API faithfully.
declare module '*.css';

declare module 'uniwind/components' {
  export * from 'react-native';
}
