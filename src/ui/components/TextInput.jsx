import React from 'react';
import { Box, Text } from 'ink';
import InkTextInput from 'ink-text-input';

export function TextInput({ label, value, onChange, placeholder, mask }) {
  return (
    <Box flexDirection="column">
      {label && <Text color="cyan">{label}</Text>}
      <Box>
        <Text color="green">{"> "}</Text>
        <InkTextInput
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          mask={mask}
        />
      </Box>
    </Box>
  );
}
