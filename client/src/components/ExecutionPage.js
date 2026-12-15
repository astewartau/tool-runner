import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  CircularProgress,
  Tabs,
  Tab,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Collapse,
  IconButton,
  Tooltip
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import StopIcon from '@mui/icons-material/Stop';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import PendingIcon from '@mui/icons-material/Pending';
import FolderIcon from '@mui/icons-material/Folder';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import RefreshIcon from '@mui/icons-material/Refresh';
import ImageIcon from '@mui/icons-material/Image';
import TableChartIcon from '@mui/icons-material/TableChart';
import AnsiToHtml from 'ansi-to-html';

import { fetchExecution, cancelExecution, createExecutionWebSocket, fetchExecutionOutputs, getNiftiUrl } from '../api';
import NiftiViewer from './NiftiViewer';

// Create ANSI converter instance
const ansiConverter = new AnsiToHtml({
  fg: '#c9d1d9',
  bg: '#0d1117',
  newline: true,
  escapeXML: true
});

// Helper to format file size
function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// Helper to check if file is a viewable NIfTI
function isNiftiFile(filename) {
  const lower = filename.toLowerCase();
  return lower.endsWith('.nii') || lower.endsWith('.nii.gz') || lower.endsWith('.mgz') || lower.endsWith('.mgh');
}

// Helper to get file icon based on extension
function getFileIcon(filename) {
  const ext = filename.toLowerCase().split('.').pop();
  if (isNiftiFile(filename)) {
    return <ImageIcon color="primary" />;
  }
  if (['csv', 'tsv', 'json', 'xlsx'].includes(ext)) {
    return <TableChartIcon color="secondary" />;
  }
  return <InsertDriveFileIcon />;
}

function ExecutionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [status, setStatus] = useState('running');
  const [exitCode, setExitCode] = useState(null);
  const [expandedOutputs, setExpandedOutputs] = useState({});
  const [viewerFile, setViewerFile] = useState(null);
  const outputRef = useRef(null);
  const wsRef = useRef(null);

  const { data: execution, isLoading } = useQuery({
    queryKey: ['execution', id],
    queryFn: () => fetchExecution(id),
    refetchInterval: status === 'running' ? 2000 : false
  });

  const { data: outputsData, refetch: refetchOutputs, isLoading: outputsLoading } = useQuery({
    queryKey: ['execution-outputs', id],
    queryFn: () => fetchExecutionOutputs(id),
    enabled: status !== 'running', // Only fetch when execution is done
  });

  useEffect(() => {
    if (execution) {
      setStdout(execution.stdout || '');
      setStderr(execution.stderr || '');
      setStatus(execution.status);
      setExitCode(execution.exitCode);
    }
  }, [execution]);

  useEffect(() => {
    // Connect to WebSocket for real-time updates
    wsRef.current = createExecutionWebSocket(id, (data) => {
      if (data.type === 'stdout') {
        setStdout(prev => prev + data.data);
      } else if (data.type === 'stderr') {
        setStderr(prev => prev + data.data);
      } else if (data.type === 'complete') {
        setStatus(data.status);
        setExitCode(data.exitCode);
      } else if (data.type === 'error') {
        setStatus('error');
        setStderr(prev => prev + '\n' + data.error);
      }
    });

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [id]);

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [stdout, stderr, tab]);

  const handleCancel = async () => {
    try {
      await cancelExecution(id);
      setStatus('cancelled');
    } catch (error) {
      console.error('Failed to cancel:', error);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'running':
        return <PendingIcon color="info" />;
      case 'completed':
        return <CheckCircleIcon color="success" />;
      case 'failed':
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <PendingIcon />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'running':
        return 'info';
      case 'completed':
        return 'success';
      case 'failed':
      case 'error':
        return 'error';
      case 'cancelled':
        return 'warning';
      default:
        return 'default';
    }
  };

  if (isLoading && !execution) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 2 }}
      >
        Back
      </Button>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {getStatusIcon()}
            <Typography variant="h5">
              {execution?.toolName || 'Execution'}
              <Typography component="span" variant="h6" color="text.secondary" sx={{ ml: 1 }}>
                ({execution?.startTime ? new Date(execution.startTime).toISOString().replace('T', ' ').substring(0, 19) : id.substring(0, 8)})
              </Typography>
            </Typography>
            <Chip
              label={status}
              color={getStatusColor()}
              size="small"
            />
          </Box>

          {status === 'running' && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<StopIcon />}
              onClick={handleCancel}
            >
              Cancel
            </Button>
          )}
        </Box>

        {status === 'running' && (
          <LinearProgress sx={{ mb: 2 }} />
        )}

        {execution && (
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary">
              Tool: {execution.toolName || 'Unknown'} (ID: {execution.toolId})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Started: {new Date(execution.startTime).toLocaleString()}
            </Typography>
            {execution.endTime && (
              <Typography variant="body2" color="text.secondary">
                Ended: {new Date(execution.endTime).toLocaleString()}
              </Typography>
            )}
            {exitCode !== null && (
              <Typography variant="body2" color="text.secondary">
                Exit Code: {exitCode}
              </Typography>
            )}
          </Box>
        )}
      </Paper>

      <Paper sx={{ p: 0 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab label="Output (stdout)" />
          <Tab label="Errors (stderr)" />
          <Tab label="Outputs" />
          <Tab label="Parameters" />
        </Tabs>

        <Box
          ref={outputRef}
          sx={{
            p: 2,
            height: '500px',
            overflow: 'auto',
            backgroundColor: tab === 2 ? 'background.paper' : '#0d1117',
            fontFamily: tab === 2 ? 'inherit' : 'monospace',
            fontSize: '13px',
            whiteSpace: tab === 2 ? 'normal' : 'pre',
            overflowX: 'auto',
            maxWidth: '100%'
          }}
        >
          {tab === 0 && (
            <pre
              style={{ margin: 0, color: '#c9d1d9' }}
              dangerouslySetInnerHTML={{
                __html: stdout ? ansiConverter.toHtml(stdout) : '(no output yet)'
              }}
            />
          )}

          {tab === 1 && (
            <pre
              style={{ margin: 0, color: '#f85149' }}
              dangerouslySetInnerHTML={{
                __html: stderr ? ansiConverter.toHtml(stderr) : '(no errors)'
              }}
            />
          )}

          {tab === 2 && (
            <Box sx={{ backgroundColor: 'background.paper' }}>
              {status === 'running' ? (
                <Typography color="text.secondary" sx={{ p: 2 }}>
                  Outputs will be available after execution completes...
                </Typography>
              ) : outputsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : !outputsData?.outputs || outputsData.outputs.length === 0 ? (
                <Typography color="text.secondary" sx={{ p: 2 }}>
                  No output file definitions found for this tool.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', gap: 2 }}>
                  {/* Output files list */}
                  <Box sx={{ flex: viewerFile ? '0 0 40%' : '1 1 100%', minWidth: 0, transition: 'flex 0.3s' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
                      <Tooltip title="Refresh outputs">
                        <IconButton size="small" onClick={() => refetchOutputs()}>
                          <RefreshIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    {outputsData.outputs.map((output) => (
                      <Box key={output.id} sx={{ mb: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            p: 1.5,
                            backgroundColor: 'action.hover',
                            cursor: 'pointer'
                          }}
                          onClick={() => setExpandedOutputs(prev => ({ ...prev, [output.id]: !prev[output.id] }))}
                        >
                          <IconButton size="small">
                            {expandedOutputs[output.id] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                          </IconButton>
                          <Box sx={{ flex: 1, ml: 1 }}>
                            <Typography variant="subtitle1" fontWeight="medium">
                              {output.name}
                              <Chip
                                label={`${output.files.length} file${output.files.length !== 1 ? 's' : ''}`}
                                size="small"
                                color={output.files.length > 0 ? 'success' : 'default'}
                                sx={{ ml: 1 }}
                              />
                              {output.optional && (
                                <Chip label="optional" size="small" variant="outlined" sx={{ ml: 0.5 }} />
                              )}
                            </Typography>
                            {output.description && (
                              <Typography variant="body2" color="text.secondary">
                                {output.description}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Collapse in={expandedOutputs[output.id]}>
                          <Box sx={{ p: 1 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontFamily: 'monospace' }}>
                              Pattern: {output.resolvedPattern}
                            </Typography>
                            {output.files.length === 0 ? (
                              <Typography color="text.secondary" sx={{ p: 1 }}>
                                No matching files found
                              </Typography>
                            ) : (
                              <List dense>
                                {output.files.map((file, idx) => {
                                  const isViewable = !file.isDirectory && isNiftiFile(file.name);
                                  return (
                                    <ListItem
                                      key={idx}
                                      sx={{
                                        borderRadius: 1,
                                        cursor: isViewable ? 'pointer' : 'default',
                                        backgroundColor: viewerFile === file.path ? 'action.selected' : 'transparent',
                                        '&:hover': { backgroundColor: 'action.hover' }
                                      }}
                                      onClick={() => {
                                        if (isViewable) {
                                          setViewerFile(viewerFile === file.path ? null : file.path);
                                        }
                                      }}
                                    >
                                      <ListItemIcon sx={{ minWidth: 36 }}>
                                        {file.isDirectory ? <FolderIcon /> : getFileIcon(file.name)}
                                      </ListItemIcon>
                                      <ListItemText
                                        primary={
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {file.name}
                                            {isViewable && (
                                              <Chip
                                                label={viewerFile === file.path ? 'viewing' : 'click to view'}
                                                size="small"
                                                color={viewerFile === file.path ? 'primary' : 'default'}
                                                variant={viewerFile === file.path ? 'filled' : 'outlined'}
                                                sx={{ fontSize: '0.7rem', height: 20 }}
                                              />
                                            )}
                                          </Box>
                                        }
                                        secondary={
                                          <Typography variant="caption" color="text.secondary" component="span">
                                            {file.path}
                                            {file.size !== null && ` (${formatFileSize(file.size)})`}
                                          </Typography>
                                        }
                                      />
                                    </ListItem>
                                  );
                                })}
                              </List>
                            )}
                          </Box>
                        </Collapse>
                      </Box>
                    ))}
                  </Box>

                  {/* NIfTI Viewer - Side panel */}
                  {viewerFile && (
                    <Box sx={{ flex: '0 0 58%', border: '1px solid', borderColor: 'primary.main', borderRadius: 1, p: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle2" color="primary">
                          Viewing: {viewerFile.split('/').pop()}
                        </Typography>
                        <Button size="small" onClick={() => setViewerFile(null)}>
                          Close
                        </Button>
                      </Box>
                      <NiftiViewer url={getNiftiUrl(viewerFile)} />
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          )}

          {tab === 3 && execution && (
            <pre style={{ margin: 0, color: '#c9d1d9' }}>
              {JSON.stringify(execution.invocation, null, 2)}
            </pre>
          )}
        </Box>
      </Paper>
    </Box>
  );
}

export default ExecutionPage;
