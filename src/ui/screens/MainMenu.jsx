import React from 'react';
import { Box, Text } from 'ink';
import SelectInput from 'ink-select-input';

export function MainMenu({ onSelect }) {
  const items = [
    { label: 'Setup GitHub Token', value: 'token' },
    { label: 'Setup Working Directory', value: 'workdir' },
    { label: 'Manage Apps', value: 'apps' },
    { label: 'Settings', value: 'settings' },
    { label: 'Exit', value: 'exit' }
  ];

  const handleSelect = (item) => {
    onSelect(item.value);
  };

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>mySimpleCi - Configuration</Text>
      </Box>
      <Box marginBottom={1}>
        <Text color="gray">Use arrow keys to navigate, Enter to select</Text>
      </Box>
      <SelectInput items={items} onSelect={handleSelect} />
    </Box>
  );
}
