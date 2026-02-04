import React from 'react';
import { Box, Text } from 'ink';

export function Table({ data, columns }) {
  if (!data || data.length === 0) {
    return <Text color="gray">No data to display</Text>;
  }

  // Calculate column widths
  const widths = {};
  columns.forEach(col => {
    widths[col.key] = Math.max(
      col.label.length,
      ...data.map(row => String(row[col.key] || '').length)
    ) + 2;
  });

  const pad = (str, width) => {
    const s = String(str || '');
    return s + ' '.repeat(Math.max(0, width - s.length));
  };

  return (
    <Box flexDirection="column">
      {/* Header */}
      <Box>
        {columns.map((col, i) => (
          <Text key={col.key} color="cyan" bold>
            {pad(col.label, widths[col.key])}
          </Text>
        ))}
      </Box>
      {/* Separator */}
      <Box>
        {columns.map((col) => (
          <Text key={col.key} color="gray">
            {'-'.repeat(widths[col.key])}
          </Text>
        ))}
      </Box>
      {/* Rows */}
      {data.map((row, rowIndex) => (
        <Box key={rowIndex}>
          {columns.map((col) => (
            <Text key={col.key} color={col.color}>
              {pad(row[col.key], widths[col.key])}
            </Text>
          ))}
        </Box>
      ))}
    </Box>
  );
}
