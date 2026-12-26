import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Everything is inlined into one index.html, so the build can be hosted (or opened) anywhere.
export default defineConfig({ plugins: [react(), viteSingleFile()], base: './' })
