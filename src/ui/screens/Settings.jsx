import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { TextInput } from '../components/TextInput.jsx';
import { StatusBar } from '../components/StatusBar.jsx';
import { ConfigManager } from '../../config/ConfigManager.js';

export function Settings({ onBack }) {
  const config = ConfigManager.loadConfig();
  const [pollInterval, setPollInterval] = useState(String(config.pollIntervalMinutes || 5));
  const [status, setStatus] = useState(null);

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    }
    if (key.return) {
      save();
    }
  });

  const save = () => {
    const interval = parseInt(pollInterval, 10);
    if (isNaN(interval) || interval < 1 || interval > 60) {
      setStatus({ type: 'error', message: 'Interval must be between 1 and 60 minutes' });
      return;
    }

    ConfigManager.saveConfig({ ...config, pollIntervalMinutes: interval });
    setStatus({ type: 'success', message: 'Settings saved!' });
    setTimeout(onBack, 1500);
  };

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>Settings</Text>
      </Box>

      <Box marginBottom={1} flexDirection="column">
        <Text color="gray">How often to check GitHub for changes.</Text>
        <Text color="gray">Lower values use more API rate limit.</Text>
      </Box>

      <Box marginBottom={1}>
        <TextInput
          label="Poll Interval (minutes, 1-60):"
          value={pollInterval}
          onChange={setPollInterval}
          placeholder="5"
        />
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text color="gray">Current Configuration:</Text>
        <Text>• Token: {config.githubToken ? <Text color="green">Configured</Text> : <Text color="red">Not set</Text>}</Text>
        <Text>• Work Dir: {config.workDir || 'Default'}</Text>
        <Text>• Apps: {ConfigManager.loadApps().length} configured</Text>
      </Box>

      <Box marginTop={1}>
        <Text color="gray">Press Enter to save, Escape to go back</Text>
      </Box>

      {status && <StatusBar message={status.message} type={status.type} />}
    </Box>
  );
}
