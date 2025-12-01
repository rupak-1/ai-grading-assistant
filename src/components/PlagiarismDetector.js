import React, { useState, useEffect } from 'react';
import { plagiarismService, gradingService, handleApiError } from '../services/api';
import { toast } from 'react-toastify';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Paper,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Security as SecurityIcon,
  Warning as WarningIcon,
  ContentCopy as ContentCopyIcon,
  ExpandMore as ExpandMoreIcon,
  PlayCircle as PlayCircleIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Timeline as TimelineIcon,
} from '@mui/icons-material';
import { TailSpin } from 'react-loader-spinner';

const PlagiarismDetector = () => {
  const [comparisons, setComparisons] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedComparison, setSelectedComparison] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  useEffect(() => {
    fetchPlagiarismData();
  }, []);

  const fetchPlagiarismData = async () => {
    try {
      const data = await plagiarismService.getPlagiarismResults();
      
      // Fetch submission details for each case
      const { examService } = await import('../services/api');
      const transformedData = await Promise.all(
        data.map(async (case_) => {
          try {
            // Get submission details from grading results
            const gradingResults = await gradingService.getGradingResults().catch(() => []);
            const sub1 = gradingResults.find(r => r.submission_id === case_.submission1_id);
            const sub2 = gradingResults.find(r => r.submission_id === case_.submission2_id);

            return {
              id: case_.id,
              submission1_id: case_.submission1_id,
              submission2_id: case_.submission2_id,
              submission1: { 
                student: sub1?.student_name || `Student ${case_.submission1_id}`, 
                exam: sub1?.exam_name || 'Unknown', 
                id: case_.submission1_id 
              },
              submission2: { 
                student: sub2?.student_name || `Student ${case_.submission2_id}`, 
                exam: sub2?.exam_name || 'Unknown', 
                id: case_.submission2_id 
              },
              similarityScore: case_.similarity_score,
              riskLevel: case_.risk_level || 'Medium',
              matchedSections: case_.matched_sections || [],
              detectedDate: case_.detected_at ? new Date(case_.detected_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              status: case_.status,
              aiConfidence: case_.ai_confidence || 0.8,
            };
          } catch (err) {
            console.error(`Error fetching details for case ${case_.id}:`, err);
            // Fallback to basic data
            return {
              id: case_.id,
              submission1_id: case_.submission1_id,
              submission2_id: case_.submission2_id,
              submission1: { 
                student: `Student ${case_.submission1_id}`, 
                exam: 'Unknown', 
                id: case_.submission1_id 
              },
              submission2: { 
                student: `Student ${case_.submission2_id}`, 
                exam: 'Unknown', 
                id: case_.submission2_id 
              },
              similarityScore: case_.similarity_score,
              riskLevel: case_.risk_level || 'Medium',
              matchedSections: case_.matched_sections || [],
              detectedDate: case_.detected_at ? new Date(case_.detected_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              status: case_.status,
              aiConfidence: case_.ai_confidence || 0.8,
            };
          }
        })
      );
      
      setComparisons(transformedData);
    } catch (error) {
      console.error('Error fetching plagiarism data:', error);
      const errorInfo = handleApiError(error);
      toast.error(errorInfo.message || 'Failed to fetch plagiarism data');
      setComparisons([]);
    }
  };

  const runNewAnalysis = async () => {
    // For now, analyze all exams or prompt for exam selection
    // TODO: Add exam selection UI
    toast.info('Please select an exam to analyze. For now, this will analyze all submissions.');
    
    setIsAnalyzing(true);
    setAnalysisProgress(0);

    try {
      // Get all exams first, then analyze the first one
      // In a real implementation, user would select an exam
      const { examService } = await import('../services/api');
      const exams = await examService.getExams({ limit: 10 });
      
      if (exams.length === 0) {
        toast.error('No exams found. Please create an exam first.');
        setIsAnalyzing(false);
        return;
      }
      
      // Use the first exam for now
      const examId = exams[0].id;
      setAnalysisProgress(50);
      
      // Run plagiarism analysis
      const result = await plagiarismService.runAnalysis(examId);
      
      setAnalysisProgress(100);
      toast.success(result.message || 'Analysis completed');
      
      // Refresh the data
      await fetchPlagiarismData();
    } catch (error) {
      const errorInfo = handleApiError(error);
      toast.error(errorInfo.message || 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
      setAnalysisProgress(0);
    }
  };

  const handleViewDetails = (comparison) => {
    setSelectedComparison(comparison);
    setDetailDialogOpen(true);
  };

  const handleStatusUpdate = async (comparisonId, newStatus) => {
    try {
      await plagiarismService.updateCaseStatus(comparisonId, newStatus);
      toast.success('Case status updated');
      // Refresh data
      await fetchPlagiarismData();
    } catch (error) {
      const errorInfo = handleApiError(error);
      toast.error(errorInfo.message || 'Failed to update status');
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'High': return 'error';
      case 'Medium': return 'warning';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'error';
      case 'pending': return 'warning';
      case 'dismissed': return 'success';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed': return <WarningIcon />;
      case 'pending': return <TimelineIcon />;
      case 'dismissed': return <CheckCircleIcon />;
      default: return null;
    }
  };

  const plagiarismStats = {
    totalComparisons: comparisons.length,
    confirmedCases: comparisons.filter(c => c.status === 'confirmed').length,
    pendingCases: comparisons.filter(c => c.status === 'pending').length,
    averageSimilarity: comparisons.length > 0
      ? (comparisons.reduce((sum, c) => sum + c.similarityScore, 0) / comparisons.length).toFixed(2)
      : 0,
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Plagiarism Detection
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        Monitor and analyze similarity between student submissions using LLM embeddings
      </Typography>

      {/* Statistics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <SecurityIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{plagiarismStats.totalComparisons}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Comparisons
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <WarningIcon sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
              <Typography variant="h4">{plagiarismStats.confirmedCases}</Typography>
              <Typography variant="body2" color="text.secondary">
                Confirmed Cases
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <TimelineIcon sx={{ fontSize: 40, color: 'warning.main', mb: 1 }} />
              <Typography variant="h4">{plagiarismStats.pendingCases}</Typography>
              <Typography variant="body2" color="text.secondary">
                Pending Review
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <ContentCopyIcon sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
              <Typography variant="h4">{plagiarismStats.averageSimilarity}</Typography>
              <Typography variant="body2" color="text.secondary">
                Avg Similarity
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Action Bar */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          Plagiarism Cases ({comparisons.length})
        </Typography>
        
        <Button
          variant="contained"
          startIcon={<PlayCircleIcon />}
          onClick={runNewAnalysis}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TailSpin color="#fff" height={16} width={16} />
              Analyzing...
            </Box>
          ) : (
            'Run New Analysis'
          )}
        </Button>
      </Box>

      {/* Progress Bar */}
      {isAnalyzing && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography gutterBottom>Analyzing submissions...</Typography>
            <LinearProgress
              variant="determinate"
              value={analysisProgress}
              sx={{ height: 8, borderRadius: 4 }}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Scanning {Math.floor(analysisProgress / 10)} pairs of submissions
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Comparisons List */}
      <List>
        {comparisons.map((comparison, index) => (
          <React.Fragment key={comparison.id}>
            <Paper sx={{ mb: 2 }}>
              <ListItem>
                <ListItemIcon>
                  <SecurityIcon color={comparison.riskLevel === 'High' ? 'error' : 'primary'} />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                      <Typography variant="body1" fontWeight="medium">
                        {comparison.submission1.student} vs {comparison.submission2.student}
                      </Typography>
                      <Chip
                        label={comparison.riskLevel}
                        color={getRiskColor(comparison.riskLevel)}
                        size="small"
                      />
                      <Chip
                        label={comparison.status}
                        color={getStatusColor(comparison.status)}
                        size="small"
                        icon={getStatusIcon(comparison.status)}
                      />
                    </Box>
                  }
                  secondary={
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Exam: {comparison.submission1.exam} • 
                        Similarity: {(comparison.similarityScore * 100).toFixed(1)}% •  
                        Detected: {comparison.detectedDate}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Matched sections: {comparison.matchedSections.length} • 
                        AI Confidence: {(comparison.aiConfidence * 100).toFixed(0)}%
                      </Typography>
                    </Box>
                  }
                />
                <ListItemSecondaryAction>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleViewDetails(comparison)}
                    >
                      View Details
                    </Button>
                    {comparison.status === 'pending' && (
                      <>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => handleStatusUpdate(comparison.id, 'confirmed')}
                          startIcon={<WarningIcon />}
                        >
                          Confirm
                        </Button>
                        <Button
                          size="small"
                          color="success"
                          onClick={() => handleStatusUpdate(comparison.id, 'dismissed')}
                          startIcon={<CheckCircleIcon />}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}
                  </Box>
                </ListItemSecondaryAction>
              </ListItem>
            </Paper>
          </React.Fragment>
        ))}
      </List>

      {/* Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Plagiarism Analysis Details
        </DialogTitle>
        <DialogContent>
          {selectedComparison && (
            <Box>
              <Alert 
                severity={selectedComparison.riskLevel === 'High' ? 'error' : 'warning'}
                sx={{ mb: 3 }}
              >
                <Typography variant="h6">
                  Risk Level: {selectedComparison.riskLevel} 
                  ({(selectedComparison.similarityScore * 100).toFixed(1)}% similarity)
                </Typography>
                <Typography variant="body2">
                  Comparison between {selectedComparison.submission1.student} and {selectedComparison.submission2.student}
                </Typography>
              </Alert>

              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Submission 1
                      </Typography>
                      <Typography variant="body2">
                        <strong>Student:</strong> {selectedComparison.submission1.student}
                      </Typography>
                      <Typography variant="body2">
                        <strong>ID:</strong> {selectedComparison.submission1.id}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Exam:</strong> {selectedComparison.submission1.exam}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Submission 2
                      </Typography>
                      <Typography variant="body2">
                        <strong>Student:</strong> {selectedComparison.submission2.student}
                      </Typography>
                      <Typography variant="body2">
                        <strong>ID:</strong> {selectedComparison.submission2.id}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Exam:</strong> {selectedComparison.submission2.exam}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              <Typography variant="h6" gutterBottom>
                Matched Sections
              </Typography>
              {selectedComparison.matchedSections.length > 0 ? (
                selectedComparison.matchedSections.map((section, index) => (
                  <Accordion key={index} sx={{ mb: 1 }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="subtitle1">
                          {section.section}
                        </Typography>
                        <Chip
                          label={`${(section.similarity * 100).toFixed(0)}% similar`}
                          color={section.similarity > 0.8 ? 'error' : 'warning'}
                          size="small"
                        />
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography variant="body2" color="text.secondary">
                        Lines {section.lineStart}-{section.lineEnd}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        AI Confidence: {(section.similarity * 100).toFixed(0)}%
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No specific matched sections identified.
                </Typography>
              )}

              <Box sx={{ mt: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Analysis Details:</strong>
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Detection Date: {selectedComparison.detectedDate}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • AI Confidence: {(selectedComparison.aiConfidence * 100).toFixed(0)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Status: {selectedComparison.status}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
          {selectedComparison?.status === 'pending' && (
            <>
              <Button
                color="error"
                onClick={() => {
                  handleStatusUpdate(selectedComparison.id, 'confirmed');
                  setDetailDialogOpen(false);
                }}
                startIcon={<WarningIcon />}
              >
                Confirm Plagiarism
              </Button>
              <Button
                color="success"
                onClick={() => {
                  handleStatusUpdate(selectedComparison.id, 'dismissed');
                  setDetailDialogOpen(false);
                }}
                startIcon={<CheckCircleIcon />}
              >
                Dismiss Case
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PlagiarismDetector;