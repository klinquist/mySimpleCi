import React from 'react';
import { Box, Text } from 'ink';

export function StatusBar({ message, type = 'info' }) {
  const colors = {
    info: 'blue',
    success: 'green',
    error: 'red',
    warning: 'yellow'
  };

  return (
    <Box marginTop={1} borderStyle="single" borderColor={colors[type]} paddingX={1}>
      <Text color={colors[type]}>{message}</Text>
    </Box>
  );
}
