import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { TextInput } from '../components/TextInput.jsx';
import { StatusBar } from '../components/StatusBar.jsx';
import { ConfigManager } from '../../config/ConfigManager.js';
import { GitHubPoller } from '../../daemon/GitHubPoller.js';

export function SetupToken({ onBack }) {
  const config = ConfigManager.loadConfig();
  const [token, setToken] = useState(config.githubToken || '');
  const [status, setStatus] = useState(null);
  const [validating, setValidating] = useState(false);

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    }
    if (key.return && token && !validating) {
      validateAndSave();
    }
  });

  const validateAndSave = async () => {
    setValidating(true);
    setStatus({ type: 'info', message: 'Validating token...' });

    const poller = new GitHubPoller(token);
    const result = await poller.validateToken();

    if (result.valid) {
      ConfigManager.saveConfig({ ...config, githubToken: token });
      setStatus({ type: 'success', message: 'Token saved successfully!' });
      setTimeout(onBack, 1500);
    } else {
      setStatus({ type: 'error', message: `Invalid token: ${result.error}` });
      setValidating(false);
    }
  };

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>Setup GitHub Token</Text>
      </Box>

      <Box marginBottom={1} flexDirection="column">
        <Text color="yellow" bold>Create a Fine-grained Personal Access Token:</Text>
        <Text color="blue">https://github.com/settings/tokens?type=beta</Text>
        <Text> </Text>
        <Text color="white">1. Click "Generate new token"</Text>
        <Text color="white">2. Set token name and expiration</Text>
        <Text color="white">3. Repository access: Select repos to monitor</Text>
        <Text color="gray">   (use "All repositories" or pick specific ones)</Text>
        <Text color="white">4. Permissions → Repository permissions:</Text>
        <Text color="green">   • Contents: Read-only</Text>
        <Text color="gray">   (This allows reading commits and cloning/pulling private repos)</Text>
        <Text color="white">5. Generate and paste the token below</Text>
      </Box>

      <Box marginBottom={1}>
        <TextInput
          label="GitHub Token:"
          value={token}
          onChange={setToken}
          placeholder="github_pat_xxxxx..."
          mask="*"
        />
      </Box>

      <Text color="gray">Press Enter to validate and save, Escape to go back</Text>

      {status && <StatusBar message={status.message} type={status.type} />}
    </Box>
  );
}
