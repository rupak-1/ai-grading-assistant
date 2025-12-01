import React, { useState, useEffect } from 'react';
import { gradingService, handleApiError } from '../services/api';
import { toast } from 'react-toastify';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Slider,
  List,
  ListItem,
  ListItemText,
  Divider,
  Badge,
  LinearProgress,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Download as DownloadIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Grade as GradeIcon,
  Warning as WarningIcon,
  Security as SecurityIcon,
  Timeline as TimelineIcon,
} from '@mui/icons-material';

const ViewResults = () => {
  const [results, setResults] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingScore, setEditingScore] = useState(null);
  const [examFilter, setExamFilter] = useState('all');
  const [gradeOverride, setGradeOverride] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    setIsLoading(true);
    try {
      console.log('Fetching grading results...');
      const data = await gradingService.getGradingResults();
      console.log('Received grading results:', data);
      
      // Transform backend data to match frontend format
      const transformedData = (data || []).map(result => ({
        id: result.submission_id,
        examName: result.exam_name || 'Unknown Exam',
        studentName: result.student_name || 'Unknown Student',
        studentId: result.student_id || '',
        originalScore: result.overall_score || 0,
        currentScore: result.overall_score || 0,
        finalGrade: result.final_grade || 'N/A',
        submissionDate: result.uploaded_at || new Date().toISOString(),
        gradingStatus: result.grading_status || 'completed',
        questions: result.questions || [],
        plagiarismscore: 0.1, // Will be fetched separately if needed
        needsReview: result.grading_status === 'needs_review',
      }));
      console.log('Transformed data:', transformedData);
      setResults(transformedData);
    } catch (error) {
      console.error('Error fetching results:', error);
      const errorInfo = handleApiError(error);
      let errorMessage = errorInfo.message || 'Failed to fetch results';
      
      if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        errorMessage = 'Cannot connect to backend. Please ensure the server is running on http://localhost:8000';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please check backend logs.';
      }
      
      toast.error(errorMessage);
      // Fallback to empty array on error
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = (exam) => {
    setSelectedExam(exam);
    setViewDialogOpen(true);
  };

  const handleEditGrade = (exam) => {
    setSelectedExam(exam);
    setGradeOverride(exam.currentScore);
    setEditingScore(exam);
    setEditDialogOpen(true);
  };

  const handleSaveOverride = async () => {
    if (selectedExam && gradeOverride !== null) {
      try {
        await gradingService.overrideGrade(
          selectedExam.id,
          null, // question_id - null for overall grade override
          gradeOverride,
          'Instructor override'
        );
        
        // Refresh results
        await fetchResults();
        
        setEditDialogOpen(false);
        setSelectedExam(null);
        setGradeOverride(null);
        setEditingScore(null);
        toast.success('Grade overridden successfully');
      } catch (error) {
        const errorInfo = handleApiError(error);
        toast.error(errorInfo.message || 'Failed to override grade');
      }
    }
  };

  const getGradeFromScore = (score) => {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  };

  const getGradeColor = (grade) => {
    switch (grade) {
      case 'A': return 'success';
      case 'B': return 'primary';
      case 'C': return 'warning';
      case 'D': return 'warning';
      case 'F': return 'error';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'processing': return 'info';
      case 'needs_review': return 'warning';
      default: return 'default';
    }
  };

  const filteredResults = examFilter === 'all' 
    ? results 
    : results.filter(result => result.gradingStatus === examFilter);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Grading Results
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        Review and manage AI-generated scores and grades
      </Typography>

      {/* Statistics Overview */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <GradeIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{results.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Submissions
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}
          sm={6}
          md={3}
        >
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <CheckIcon sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
              <Typography variant="h4">
                {results.filter(r => r.currentScore >= 80).length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                High Scores (A/B)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <WarningIcon sx={{ fontSize: 40, color: 'warning.main', mb: 1 }} />
              <Typography variant="h4">
                {results.filter(r => r.needsReview).length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Need Review
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <SecurityIcon sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
              <Typography variant="h4">
                {results.filter(r => r.plagiarismscore > 0.3).length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Plagiarism Flags
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter and Actions */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Filter by Status</InputLabel>
          <Select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            label="Filter by Status"
          >
            <MenuItem value="all">All Submissions</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="processing">Processing</MenuItem>
            <MenuItem value="needs_review">Needs Review</MenuItem>
          </Select>
        </FormControl>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => {/* Export functionality */}}
          >
            Export Results
          </Button>
          <Button
            variant="contained"
            onClick={fetchResults}
            disabled={isLoading}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Results Table */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <LinearProgress sx={{ width: '100%' }} />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Student</TableCell>
                <TableCell>Exam</TableCell>
                <TableCell align="center">Score</TableCell>
                <TableCell align="center">Grade</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Plagiarism</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredResults.map((result) => (
                <TableRow key={result.id} hover>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="medium">
                        {result.studentName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {result.studentId}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">{result.examName}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {result.submissionDate}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography variant="body1" fontWeight="medium">
                        {result.currentScore}%
                      </Typography>
                      {result.currentScore !== result.originalScore && (
                        <Badge
                          badgeContent={`-${result.originalScore - result.currentScore}`}
                          color="error"
                          sx={{ ml: 1 }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={result.finalGrade}
                      color={getGradeColor(result.finalGrade)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={result.gradingStatus}
                      color={getStatusColor(result.gradingStatus)}
                      size="small"
                      icon={result.needsReview ? <WarningIcon /> : <CheckIcon />}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={`${(result.plagiarismscore * 100).toFixed(0)}%`}
                      color={result.plagiarismscore > 0.3 ? 'error' : 'success'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleViewDetails(result)}
                        color="primary"
                      >
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleEditGrade(result)}
                        color="secondary"
                      >
                        <EditIcon />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* View Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Exam Details - {selectedExam?.studentName}
            </Typography>
            <Chip
              label={selectedExam?.examName}
              color="primary"
              size="small"
            />
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedExam && (
            <Box>
              {/* Overall Score */}
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="h6">
                  Overall Score: {selectedExam.currentScore}% 
                  (Grade: {selectedExam.finalGrade})
                </Typography>
                <Typography variant="body2">
                  Confidence: {selectedExam.plagiarismscore < 0.3 ? 'High' : 'Medium'} 
                  {selectedExam.plagiarismscore > 0.3 && ' - Check for plagiarism'}
                </Typography>
              </Alert>

              {/* Question Breakdown */}
              <Typography variant="h6" gutterBottom>
                Question Breakdown
              </Typography>
              <List>
                {selectedExam.questions.map((question, index) => (
                  <ListItem key={question.qNum} divider={index < selectedExam.questions.length - 1}>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle1">
                            Question {question.qNum}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Chip
                              label={`${question.aiScore}%`}
                              color={question.aiScore >= 80 ? 'success' : question.aiScore >= 60 ? 'warning' : 'error'}
                              size="small"
                            />
                            <Typography variant="body2" color="text.secondary">
                              {(question.confidence * 100).toFixed(0)}% confidence
                            </Typography>
                          </Box>
                        </Box>
                      }
                      secondary={question.text}
                    />
                    <Box sx={{ width: 200 }}>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        AI Confidence
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={question.confidence * 100}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => {
              setViewDialogOpen(false);
              handleEditGrade(selectedExam);
            }}
          >
            Edit Score
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Grade Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Override Grade</DialogTitle>
        <DialogContent>
          {editingScore && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="body1">
                  Overriding grade for <strong>{editingScore.studentName}</strong>
                </Typography>
                <Typography variant="body2">
                  Original AI Score: {editingScore.originalScore}%
                </Typography>
              </Alert>

              <TextField
                fullWidth
                label="New Score"
                type="number"
                value={gradeOverride}
                onChange={(e) => setGradeOverride(parseInt(e.target.value))}
                inputProps={{ min: 0, max: 100 }}
                sx={{ mb: 2 }}
              />

              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Grade: {getGradeFromScore(gradeOverride)} ({gradeOverride}%)
              </Typography>

              <TextField
                fullWidth
                label="Reason for Override (Optional)"
                multiline
                rows={3}
                placeholder="Explain why this score was overridden..."
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveOverride} variant="contained">
            Save Override
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ViewResults;
