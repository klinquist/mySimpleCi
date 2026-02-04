import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import { TextInput } from '../components/TextInput.jsx';
import { StatusBar } from '../components/StatusBar.jsx';
import { ConfigManager } from '../../config/ConfigManager.js';
import { getAvailableInterpreters } from '../../utils/interpreters.js';

export function AddEditApp({ appName, onBack }) {
  const existingApp = appName ? ConfigManager.getAppByName(appName) : null;
  const isEditing = !!existingApp;

  const [name, setName] = useState(existingApp?.name || '');
  const [repoUrl, setRepoUrl] = useState(existingApp?.repoUrl || '');
  const [branch, setBranch] = useState(existingApp?.branch || 'main');
  const [scriptPath, setScriptPath] = useState(existingApp?.scriptPath || '');
  const [interpreter, setInterpreter] = useState(existingApp?.interpreter || 'node');
  const [currentField, setCurrentField] = useState(0);
  const [status, setStatus] = useState(null);

  const availableInterpreters = getAvailableInterpreters();

  const fields = [
    { label: 'App Name', value: name, setter: setName, placeholder: 'my-api', type: 'text' },
    { label: 'Repository URL', value: repoUrl, setter: setRepoUrl, placeholder: 'https://github.com/user/repo', type: 'text' },
    { label: 'Branch', value: branch, setter: setBranch, placeholder: 'main', type: 'text' },
    { label: 'Script Path (relative to repo root)', value: scriptPath, setter: setScriptPath, placeholder: 'src/index.js', type: 'text' },
    { label: 'Interpreter', value: interpreter, setter: setInterpreter, type: 'select', options: availableInterpreters }
  ];

  const currentFieldData = fields[currentField];
  const isSelectField = currentFieldData?.type === 'select';

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    }
    // For select fields, Tab moves to next field, Enter on last field saves
    if (key.tab) {
      setCurrentField((currentField + 1) % fields.length);
    }
    // For text fields, Enter moves to next or saves on last
    if (key.return && !isSelectField) {
      if (currentField < fields.length - 1) {
        setCurrentField(currentField + 1);
      } else {
        save();
      }
    }
  });

  const validate = () => {
    if (!name.trim()) {
      return 'App name is required';
    }
    if (!repoUrl.trim()) {
      return 'Repository URL is required';
    }
    if (!repoUrl.includes('github.com')) {
      return 'Only GitHub repositories are supported';
    }
    if (!scriptPath.trim()) {
      return 'Script path is required';
    }
    if (!isEditing && ConfigManager.getAppByName(name)) {
      return 'An app with this name already exists';
    }
    return null;
  };

  const save = () => {
    const error = validate();
    if (error) {
      setStatus({ type: 'error', message: error });
      return;
    }

    const appData = {
      name: name.trim(),
      repoUrl: repoUrl.trim(),
      branch: branch.trim() || 'main',
      scriptPath: scriptPath.trim(),
      interpreter: interpreter || 'node',
      lastSha: existingApp?.lastSha || null
    };

    if (isEditing) {
      ConfigManager.updateApp(appName, appData);
      setStatus({ type: 'success', message: 'App updated!' });
    } else {
      ConfigManager.addApp(appData);
      setStatus({ type: 'success', message: 'App added!' });
    }

    setTimeout(onBack, 1500);
  };

  return (
    <Box flexDirection="column">
      <Box marginBottom={1}>
        <Text color="cyan" bold>{isEditing ? 'Edit App' : 'Add New App'}</Text>
      </Box>

      {fields.map((field, index) => (
        <Box key={field.label} marginBottom={1}>
          {index === currentField ? (
            field.type === 'select' ? (
              <Box flexDirection="column">
                <Text color="cyan">{field.label}:</Text>
                <SelectInput
                  items={field.options}
                  initialIndex={field.options.findIndex(o => o.value === field.value)}
                  onSelect={(item) => {
                    field.setter(item.value);
                    if (currentField < fields.length - 1) {
                      setCurrentField(currentField + 1);
                    } else {
                      save();
                    }
                  }}
                />
              </Box>
            ) : (
              <TextInput
                label={field.label + ':'}
                value={field.value}
                onChange={field.setter}
                placeholder={field.placeholder}
              />
            )
          ) : (
            <Box flexDirection="column">
              <Text color="gray">{field.label}:</Text>
              <Text color="white">
                {field.type === 'select'
                  ? field.options.find(o => o.value === field.value)?.label || field.value
                  : field.value || <Text color="gray">(empty)</Text>}
              </Text>
            </Box>
          )}
        </Box>
      ))}

      <Box marginTop={1}>
        <Text color="gray">Tab/Enter to next field, Enter on last field to save, Escape to cancel</Text>
      </Box>

      {status && <StatusBar message={status.message} type={status.type} />}
    </Box>
  );
}
