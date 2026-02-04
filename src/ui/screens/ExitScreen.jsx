import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import SelectInput from 'ink-select-input';
import { StatusBar } from '../components/StatusBar.jsx';
import {
  isPm2GloballyInstalled,
  installPm2Globally,
  isMySimpleCiRunningInPm2,
  startMySimpleCiInPm2,
  restartMySimpleCiInPm2,
  getMySimpleCiInterpreter
} from '../../utils/pm2Check.js';

export function ExitScreen({ onBack, onExit }) {
  const { exit } = useApp();
  const [pm2Installed, setPm2Installed] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState(null);
  const [installing, setInstalling] = useState(false);
  const [showPm2Options, setShowPm2Options] = useState(false);

  useEffect(() => {
    const installed = isPm2GloballyInstalled();
    setPm2Installed(installed);
    if (installed) {
      setIsRunning(isMySimpleCiRunningInPm2());
    }
  }, []);

  if (pm2Installed === null) {
    return <Text>Checking PM2 status...</Text>;
  }

  const handleInstallPm2 = async () => {
    setInstalling(true);
    setStatus({ type: 'info', message: 'Installing PM2 globally...' });

    try {
      await installPm2Globally();
      setPm2Installed(true);
      setStatus({ type: 'success', message: 'PM2 installed successfully!' });
    } catch (err) {
      setStatus({ type: 'error', message: `Failed to install PM2: ${err.message}` });
    }

    setInstalling(false);
  };

  const handleStartInPm2 = async () => {
    setStatus({ type: 'info', message: 'Starting mySimpleCi in PM2...' });

    try {
      if (isRunning) {
        await restartMySimpleCiInPm2();
        setStatus({ type: 'success', message: 'mySimpleCi restarted in PM2!' });
      } else {
        await startMySimpleCiInPm2();
        setStatus({ type: 'success', message: 'mySimpleCi started in PM2!' });
      }
      setIsRunning(true);
      setTimeout(() => {
        exit();
        onExit();
      }, 1500);
    } catch (err) {
      setStatus({ type: 'error', message: `Failed: ${err.message}` });
    }
  };

  const handleSelect = async (item) => {
    if (item.value === 'back') {
      onBack();
    } else if (item.value === 'exit') {
      exit();
      onExit();
    } else if (item.value === 'install-pm2') {
      await handleInstallPm2();
    } else if (item.value === 'start-pm2') {
      await handleStartInPm2();
    } else if (item.value === 'show-pm2') {
      setShowPm2Options(true);
    }
  };

  // Show PM2 install prompt if not installed
  if (!pm2Installed && !installing) {
    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text color="yellow" bold>PM2 Not Installed Globally</Text>
        </Box>
        <Box marginBottom={1} flexDirection="column">
          <Text color="gray">PM2 is recommended for running mySimpleCi as a background service.</Text>
          <Text color="gray">Would you like to install it globally?</Text>
        </Box>
        <SelectInput
          items={[
            { label: 'Yes, install PM2 globally (npm install -g pm2)', value: 'install-pm2' },
            { label: 'No, just exit', value: 'exit' },
            { label: 'Back to menu', value: 'back' }
          ]}
          onSelect={handleSelect}
        />
        {status && <StatusBar message={status.message} type={status.type} />}
      </Box>
    );
  }

  if (installing) {
    return (
      <Box flexDirection="column">
        <Text color="cyan">Installing PM2...</Text>
        {status && <StatusBar message={status.message} type={status.type} />}
      </Box>
    );
  }

  // PM2 is installed - show daemon options
  if (showPm2Options || pm2Installed) {
    const { name: interpreterName } = getMySimpleCiInterpreter();
    const items = isRunning
      ? [
          { label: 'Restart mySimpleCi daemon (pm2 restart)', value: 'start-pm2' },
          { label: 'Just exit', value: 'exit' },
          { label: 'Back to menu', value: 'back' }
        ]
      : [
          { label: `Start mySimpleCi as daemon (using ${interpreterName})`, value: 'start-pm2' },
          { label: 'Just exit', value: 'exit' },
          { label: 'Back to menu', value: 'back' }
        ];

    return (
      <Box flexDirection="column">
        <Box marginBottom={1}>
          <Text color="cyan" bold>Start mySimpleCi Daemon?</Text>
        </Box>
        <Box marginBottom={1} flexDirection="column">
          {isRunning ? (
            <Text color="green">mySimpleCi is currently running in PM2</Text>
          ) : (
            <>
              <Text color="gray">mySimpleCi is not running as a daemon</Text>
              <Text color="gray">Will use: <Text color="yellow">{interpreterName}</Text></Text>
            </>
          )}
        </Box>
        <SelectInput items={items} onSelect={handleSelect} />
        {status && <StatusBar message={status.message} type={status.type} />}
      </Box>
    );
  }

  return null;
}
