const { spawnSync } = require('child_process')
const { join } = require('path')

const projectRoot = __dirname ? join(__dirname, '..') : process.cwd()
const rustRagDir = join(projectRoot, 'rust-rag')

const runCommand = (cmd, args) => {
  const result = spawnSync(cmd, args, {
    cwd: rustRagDir,
    stdio: 'inherit',
    shell: process.platform === 'win32'
  })

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed with code ${result.status}`)
  }
}

const ensureRustRagBuilt = () => {
  console.log('[rag-build] Installing rust-rag dependencies...')
  runCommand('npm', ['install'])

  console.log('[rag-build] Building rust-rag native module...')
  runCommand('npm', ['run', 'build'])

  console.log('[rag-build] rust-rag build complete')
}

try {
  ensureRustRagBuilt()
} catch (error) {
  console.error('[rag-build] Failed to build rust-rag module')
  console.error(error)
  process.exit(1)
}
