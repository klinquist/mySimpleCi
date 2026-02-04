import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import { Table } from '../components/Table.jsx';
import { StatusBar } from '../components/StatusBar.jsx';
import { ConfigManager } from '../../config/ConfigManager.js';

export function AppList({ onBack, onAddApp, onEditApp }) {
  const [apps, setApps] = useState(ConfigManager.loadApps());
  const [selectedApp, setSelectedApp] = useState(null);
  const [status, setStatus] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const columns = [
    { key: 'name', label: 'Name', color: 'white' },
    { key: 'repoUrl', label: 'Repository', color: 'gray' },
    { key: 'branch', label: 'Branch', color: 'yellow' },
    { key: 'scriptPath', label: 'Script', color: 'cyan' }
  ];

  const menuItems = selectedApp
    ? [
        { label: 'Edit', value: 'edit' },
        { label: 'Delete', value: 'delete' },
        { label: 'Back to List', value: 'back' }
      ]
    : [
        { label: 'Add New App', value: 'add' },
        { label: 'Back to Menu', value: 'menu' }
      ];

  useInput((input, key) => {
    if (key.escape) {
      if (confirmDelete) {
        setConfirmDelete(false);
      } else if (selectedApp) {
        setSelectedApp(null);
      } else {
        onBack();
      }
    }
  });

  const handleSelect = (item) => {
    if (item.value === 'add') {
      onAddApp();
    } else if (item.value === 'menu') {
      onBack();
    } else if (item.value === 'edit') {
      onEditApp(selectedApp);
    } else if (item.value === 'delete') {
      setConfirmDelete(true);
    } else if (item.value === 'back') {
      setSelectedApp(null);
    }
  };

  const handleAppClick = (app) => {
    setSelectedApp(app.name);
  };

  const handleConfirmDelete = (item) => {
    if (item.value === 'yes') {
      ConfigManager.deleteApp(selectedApp);
      setApps(ConfigManager.loadApps());
      setStatus({ type: 'success', message: `App "${selectedApp}" deleted` });
      setSelectedApp(null);
      setTimeout(() => setStatus(null), 2000);
    }
    setConfirmDelete(false);
  };

  if (confirmDelete) {
    return (
      <Box flexDirection="column">
        <Text color="red" bold>Delete "{selectedApp}"?</Text>
        <Text color="gray">This will only remove the app from monitoring.</Text>
        <Text color="gray">The PM2 process and cloned repo will not be affected.</Text>
        <Box marginTop={1}>
          <SelectInput
            items={[
              { label: 'No, cancel', value: 'no' },
              { label: 'Yes, delete', value: 'yes' }
            ]}
            onSelect={handleConfirmDelete}
          />
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>Manage Apps</Text>
      </Box>

      {apps.length > 0 ? (
        <Box marginBottom={1} flexDirection="column">
          <Table data={apps} columns={columns} />
          <Box marginTop={1}>
            <Text color="gray">Select an app to edit/delete:</Text>
          </Box>
          <SelectInput
            items={apps.map(app => ({ label: app.name, value: app.name }))}
            onSelect={(item) => handleAppClick({ name: item.value })}
          />
        </Box>
      ) : (
        <Box marginBottom={1}>
          <Text color="gray">No apps configured yet.</Text>
        </Box>
      )}

      {selectedApp && (
        <Box marginTop={1} flexDirection="column">
          <Text color="yellow">Selected: {selectedApp}</Text>
          <SelectInput items={menuItems} onSelect={handleSelect} />
        </Box>
      )}

      {!selectedApp && (
        <Box marginTop={1}>
          <SelectInput items={menuItems} onSelect={handleSelect} />
        </Box>
      )}

      {status && <StatusBar message={status.message} type={status.type} />}
    </Box>
  );
}
