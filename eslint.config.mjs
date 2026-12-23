import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'out/**', 'next-env.d.ts', 'public/**'] },
  ...next,
  ...typescript,
  { rules: { '@next/next/no-img-element': 'off' } }, // A static export has no image optimizer to use.
];
export default config;
