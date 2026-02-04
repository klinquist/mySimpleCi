import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { TextInput } from '../components/TextInput.jsx';
import { StatusBar } from '../components/StatusBar.jsx';
import { ConfigManager } from '../../config/ConfigManager.js';
import fs from 'fs';
import path from 'path';

export function SetupWorkDir({ onBack }) {
  const config = ConfigManager.loadConfig();
  const [workDir, setWorkDir] = useState(config.workDir || ConfigManager.getReposDir());
  const [status, setStatus] = useState(null);

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    }
    if (key.return && workDir) {
      validateAndSave();
    }
  });

  const validateAndSave = async () => {
    const expandedPath = workDir.replace(/^~/, process.env.HOME);
    const absolutePath = path.resolve(expandedPath);

    // Try to create directory if it doesn't exist
    try {
      if (!fs.existsSync(absolutePath)) {
        fs.mkdirSync(absolutePath, { recursive: true });
      }
    } catch (err) {
      setStatus({ type: 'error', message: `Cannot create directory: ${err.message}` });
      return;
    }

    const result = await ConfigManager.validateWorkDir(absolutePath);

    if (result.valid) {
      ConfigManager.saveConfig({ ...config, workDir: absolutePath });
      setStatus({ type: 'success', message: 'Working directory saved!' });
      setTimeout(onBack, 1500);
    } else {
      setStatus({ type: 'error', message: `Invalid directory: ${result.error}` });
    }
  };

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>Setup Working Directory</Text>
      </Box>

      <Box marginBottom={1} flexDirection="column">
        <Text color="gray">This is where repositories will be cloned.</Text>
        <Text color="gray">Default: ~/.mySimpleCi/repos</Text>
      </Box>

      <Box marginBottom={1}>
        <TextInput
          label="Working Directory:"
          value={workDir}
          onChange={setWorkDir}
          placeholder="/path/to/repos"
        />
      </Box>

      <Text color="gray">Press Enter to save, Escape to go back</Text>

      {status && <StatusBar message={status.message} type={status.type} />}
    </Box>
  );
}
