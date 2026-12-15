import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  TextField,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import { fetchNiwrapPackages, fetchNiwrapPackageTools, refreshNiwrap } from '../api';

// Helper to open URLs in system browser (Electron) or new tab (web)
const openExternalUrl = (url) => {
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

function NiwrapPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedPackage, setSelectedPackage] = useState('all');
  const [expandedPackage, setExpandedPackage] = useState(null);

  const { data: packagesData, isLoading: packagesLoading, error: packagesError } = useQuery({
    queryKey: ['niwrap-packages'],
    queryFn: fetchNiwrapPackages
  });

  const refreshMutation = useMutation({
    mutationFn: refreshNiwrap,
    onSuccess: () => {
      queryClient.invalidateQueries(['niwrap-packages']);
      queryClient.invalidateQueries(['niwrap-tools']);
    }
  });

  const packages = packagesData?.packages || [];
  const available = packagesData?.available !== false;

  if (packagesLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!available) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        NiWrap is not installed. Clone the repository to ~/repos/niwrap to enable this feature.
        <Button
          size="small"
          startIcon={<OpenInNewIcon />}
          onClick={() => openExternalUrl('https://github.com/styx-api/niwrap')}
          sx={{ ml: 2 }}
        >
          View on GitHub
        </Button>
      </Alert>
    );
  }

  if (packagesError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Failed to load NiWrap packages: {packagesError.message}
      </Alert>
    );
  }

  const filteredPackages = selectedPackage === 'all'
    ? packages
    : packages.filter(p => p.name === selectedPackage);

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        NiWrap provides high-quality Boutiques descriptors for popular neuroimaging tools.
        These run via Docker containers with well-tested parameters.
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search tools..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
          }}
        />

        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Package</InputLabel>
          <Select
            value={selectedPackage}
            label="Package"
            onChange={(e) => setSelectedPackage(e.target.value)}
          >
            <MenuItem value="all">All Packages</MenuItem>
            {packages.map(pkg => (
              <MenuItem key={pkg.name} value={pkg.name}>
                {pkg.title || pkg.name} ({pkg.toolCount || 0})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Tooltip title="Refresh cache">
          <IconButton
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            {refreshMutation.isPending ? <CircularProgress size={24} /> : <RefreshIcon />}
          </IconButton>
        </Tooltip>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {filteredPackages.length} packages, {filteredPackages.reduce((sum, p) => sum + (p.toolCount || 0), 0)} tools total
      </Typography>

      {filteredPackages.map(pkg => (
        <PackageAccordion
          key={pkg.name}
          pkg={pkg}
          search={search}
          expanded={expandedPackage === pkg.name}
          onToggle={() => setExpandedPackage(expandedPackage === pkg.name ? null : pkg.name)}
          onNavigate={(toolId) => navigate(`/niwrap/${encodeURIComponent(toolId)}`)}
        />
      ))}
    </Box>
  );
}

function PackageAccordion({ pkg, search, expanded, onToggle, onNavigate }) {
  const { data: toolsData, isLoading } = useQuery({
    queryKey: ['niwrap-package-tools', pkg.name],
    queryFn: () => fetchNiwrapPackageTools(pkg.name),
    enabled: expanded
  });

  const tools = toolsData?.tools || [];
  const container = toolsData?.container;

  const filteredTools = search
    ? tools.filter(t =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase())
      )
    : tools;

  return (
    <Accordion expanded={expanded} onChange={onToggle} sx={{ mb: 1 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%', pr: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {pkg.title || pkg.name}
          </Typography>
          <Chip size="small" label={`${pkg.toolCount || 0} tools`} />
          {pkg.defaultVersion && (
            <Chip size="small" label={`v${pkg.defaultVersion}`} variant="outlined" />
          )}
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        {pkg.description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {pkg.description.split('\n')[0]}
          </Typography>
        )}

        {container && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Container:{' '}
            </Typography>
            <Typography
              variant="caption"
              component="code"
              sx={{
                fontFamily: 'monospace',
                backgroundColor: 'action.hover',
                px: 1,
                py: 0.5,
                borderRadius: 1
              }}
            >
              {container}
            </Typography>
          </Box>
        )}

        {pkg.urls?.[0] && (
          <Button
            size="small"
            startIcon={<OpenInNewIcon />}
            onClick={() => {
              if (window.electronAPI?.openExternal) {
                window.electronAPI.openExternal(pkg.urls[0]);
              } else {
                window.open(pkg.urls[0], '_blank', 'noopener,noreferrer');
              }
            }}
            sx={{ mb: 2 }}
          >
            Documentation
          </Button>
        )}

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Grid container spacing={2}>
            {filteredTools.map(tool => (
              <Grid item xs={12} sm={6} md={4} key={tool.id}>
                <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                    <Typography variant="subtitle1" component="div" noWrap>
                      {tool.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: '2.5em'
                      }}
                    >
                      {tool.description?.split('\n')[0] || 'No description'}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <Button size="small" onClick={() => onNavigate(tool.id)}>
                      Configure
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
            {filteredTools.length === 0 && !isLoading && (
              <Grid item xs={12}>
                <Typography color="text.secondary" align="center">
                  No matching tools found
                </Typography>
              </Grid>
            )}
          </Grid>
        )}
      </AccordionDetails>
    </Accordion>
  );
}

export default NiwrapPage;
