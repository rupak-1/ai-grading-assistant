import React, { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-toastify';
import {
  Box,
  Typography,
  Button,
  Paper,
  Card,
  CardContent,
  Grid,
  Chip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Alert,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Image as ImageIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';
import { TailSpin } from 'react-loader-spinner';
import { examService, gradingService, handleApiError } from '../services/api';

const UploadExam = () => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [processingFiles, setProcessingFiles] = useState(new Set());
  const [uploadProgress, setUploadProgress] = useState(0);
  const [backendConnected, setBackendConnected] = useState(null); // null = checking, true = connected, false = disconnected

  // Test backend connection on mount
  useEffect(() => {
    const testConnection = async () => {
      try {
        const result = await examService.testConnection();
        setBackendConnected(result.success);
        if (!result.success) {
          console.error('Backend connection test failed:', result.error);
          toast.error('Cannot connect to backend server. Please ensure it is running on http://localhost:8000', { autoClose: 10000 });
        }
      } catch (error) {
        console.error('Connection test error:', error);
        setBackendConnected(false);
        toast.error('Cannot connect to backend server. Please ensure it is running on http://localhost:8000', { autoClose: 10000 });
      }
    };
    
    testConnection();
  }, []);
  const [examSettings, setExamSettings] = useState({
    examName: '',
    courseName: '',
    instructor: '',
    dueDate: '',
    gradingRubric: 'standard',
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [currentExamId, setCurrentExamId] = useState(null);

  const onDrop = (acceptedFiles) => {
    const newFiles = acceptedFiles.map((file) => ({
      id: Date.now() + Math.random(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: URL.createObjectURL(file),
      status: 'pending',
      studentName: '',
      plagiarismScore: null,
    }));
    setUploadedFiles((prev) => [...prev, ...newFiles]);
    toast.success(`${acceptedFiles.length} file(s) added successfully`);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'],
      'application/pdf': ['.pdf'],
    },
    multiple: true,
  });

  const removeFile = (fileId) => {
    setUploadedFiles((prev) => prev.filter((file) => file.id !== fileId));
  };

  const editStudentName = (fileId, studentName) => {
    setUploadedFiles((prev) =>
      prev.map((file) =>
        file.id === fileId ? { ...file, studentName } : file
      )
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type) => {
    if (type.startsWith('image/')) {
      return <ImageIcon />;
    }
    return <DescriptionIcon />;
  };

  const startProcessing = async () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please upload at least one file');
      return;
    }

    if (!currentExamId) {
      toast.error('Please configure exam settings first');
      return;
    }

    setIsUploading(true);
    const filesToProcess = uploadedFiles.filter((file) => file.status === 'pending');

    // Check if there are any files to process
    if (filesToProcess.length === 0) {
      toast.info('All files have already been processed. Upload new files to process them.');
      setIsUploading(false);
      return;
    }

    try {
      // Upload files to backend
      const fileObjects = filesToProcess
        .filter(f => f.file) // Only include files that still have the file object
        .map(f => f.file);
      
      if (fileObjects.length === 0) {
        toast.error('No valid files to upload. Please upload new files.');
        setIsUploading(false);
        return;
      }
      
      setUploadProgress(25);
      
      const submissions = await examService.uploadExam(fileObjects, currentExamId);

      setUploadProgress(50);

      // Update file statuses
      const updatedFiles = uploadedFiles.map((f, idx) => {
        const submission = submissions[idx];
        if (submission) {
          return {
            ...f,
            id: submission.id,
            status: submission.ocr_status === 'completed' ? 'completed' : 'processing',
            studentName: submission.student_name,
          };
        }
        return f;
      });
      
      setUploadedFiles(updatedFiles);
      
      // Trigger grading for completed OCR files in the background (non-blocking)
      // Wait a bit to ensure OCR processing is fully complete
      const completedSubmissions = submissions.filter(
        s => s.ocr_status === 'completed' && s.id
      );
      
      if (completedSubmissions.length > 0) {
        // Process grading in the background after a short delay
        // Use a longer delay to ensure OCR text is fully saved
        setTimeout(() => {
          completedSubmissions.forEach(async (submission) => {
            try {
              // Wait a bit more to ensure database is ready
              await new Promise(resolve => setTimeout(resolve, 500));
              await gradingService.processGrading(submission.id);
              console.log(`✅ Grading completed for submission ${submission.id}`);
            } catch (error) {
              console.error(`❌ Grading error for submission ${submission.id}:`, error);
              // Silently fail - don't show error to user
              // Grading can be triggered manually later or will be retried
            }
          });
        }, 2000); // Wait 2 seconds before triggering grading
      }

      setUploadProgress(100);
      toast.success('Files uploaded and processed successfully! View results in the "View Results" page.');
    } catch (error) {
      const errorInfo = handleApiError(error);
      console.error('Upload error:', error);
      console.error('Error details:', errorInfo);
      console.error('Error response:', error.response);
      console.error('Error request:', error.request);
      
      // Show more specific error message
      let errorMessage = errorInfo.message || 'Error uploading files';
      
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout. The file might be too large or the server is slow.';
      } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        errorMessage = 'Network error. Please check:\n1. Backend server is running (http://localhost:8000)\n2. No firewall blocking the connection\n3. Check browser console for CORS errors';
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.response?.status === 404) {
        errorMessage = 'Exam not found. Please configure exam settings again.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error. Please check backend logs.';
      } else if (error.response?.status === 413) {
        errorMessage = 'File too large. Please upload smaller files.';
      }
      
      toast.error(errorMessage, { autoClose: 5000 });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSettingsSave = async () => {
    try {
      // Create exam in backend
      const examData = {
        exam_name: examSettings.examName,
        course_name: examSettings.courseName,
        instructor: examSettings.instructor,
        due_date: examSettings.dueDate || null,
        grading_rubric: examSettings.gradingRubric,
      };
      
      console.log('Creating exam with data:', examData);
      const exam = await examService.createExam(examData);
      console.log('Exam created successfully:', exam);
      setCurrentExamId(exam.id);
      setSettingsOpen(false);
      toast.success('Exam settings saved');
    } catch (error) {
      console.error('Error creating exam:', error);
      const errorInfo = handleApiError(error);
      let errorMessage = errorInfo.message || 'Failed to save exam settings';
      
      if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        errorMessage = 'Cannot connect to backend. Please ensure the server is running on http://localhost:8000';
      }
      
      toast.error(errorMessage);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'processing':
        return 'info';
      case 'error':
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon />;
      case 'processing':
        return <WarningIcon />;
      case 'error':
        return <WarningIcon />;
      default:
        return null;
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Upload Exam Papers
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        Upload scanned or photographed exam papers for AI-powered grading
      </Typography>

      {/* Exam Settings */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Exam Settings</Typography>
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => setSettingsOpen(true)}
            >
              Configure
            </Button>
          </Box>
          
          {examSettings.examName && (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Exam Name</Typography>
                <Typography variant="body1">{examSettings.examName}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Course</Typography>
                <Typography variant="body1">{examSettings.courseName || 'Not specified'}</Typography>
              </Grid>
            </Grid>
          )}

          {!currentExamId && (
            <Alert severity="info">
              Click "Configure" to set up exam details and save them before uploading files.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Upload Area */}
      <Paper
        {...getRootProps()}
        sx={{
          p: 4,
          mb: 4,
          cursor: 'pointer',
          border: isDragActive ? '2px dashed' : '2px dashed',
          borderColor: isDragActive ? 'grey.400' : 'grey.300',
          borderRadius: 2,
          backgroundColor: isDragActive ? 'action.hover' : 'background.paper',
          transition: 'all 0.2s',
          '&:hover': {
            borderColor: 'grey.400',
            backgroundColor: 'action.hover',
          },
        }}
      >
        <input {...getInputProps()} />
        <Box sx={{ textAlign: 'center' }}>
          <CloudUploadIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            {isDragActive ? 'Drop files here' : 'Drag & drop exam papers here'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            or click to browse files
          </Typography>
          <Typography variant="caption" display="block">
            Supported formats: JPG, PNG, PDF (Max 10MB per file)
          </Typography>
        </Box>
      </Paper>

      {/* Upload Progress */}
      {(isUploading || processingFiles.size > 0) && (
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography marginLeft={`${uploadProgress}%`}>Processing Files...</Typography>
            <LinearProgress
              variant="determinate"
              value={uploadProgress}
              sx={{ height: 8, borderRadius: 4 }}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {isUploading ? 'Uploading and processing files...' : 'OCR and AI analysis in progress...'}
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* File List */}
      {uploadedFiles.length > 0 && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Uploaded Files ({uploadedFiles.length})
              </Typography>
              {uploadedFiles.some(f => f.status === 'completed') && (
                <Button
                  variant="text"
                  size="small"
                  onClick={() => window.location.href = '/results'}
                  sx={{ textTransform: 'none' }}
                >
                  View Processed Files →
                </Button>
              )}
            </Box>
            <List>
              {uploadedFiles.map((file, index) => (
                <React.Fragment key={file.id}>
                  <ListItem>
                    <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                      {getFileIcon(file.type)}
                    </Box>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body1">{file.name}</Typography>
                          <Chip
                            label={file.status}
                            color={getStatusColor(file.status)}
                            size="small"
                            icon={getStatusIcon(file.status)}
                          />
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            Size: {formatFileSize(file.size)}
                          </Typography>
                          {file.studentName && (
                            <Typography variant="body2" color="text.secondary">
                              Student: {file.studentName}
                            </Typography>
                          )}
                          {file.score && (
                            <Typography variant="body2" color="text.secondary">
                              Score: {file.score}%
                            </Typography>
                          )}
                          {file.plagiarismScore && (
                            <Typography variant="body2" color="text.secondary">
                              Plagiarism Score: {(file.plagiarismScore * 100).toFixed(1)}%
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => removeFile(file.id)}
                        disabled={processingFiles.has(file.id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                  {index < uploadedFiles.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      {uploadedFiles.length > 0 && (
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between' }}>
          <Button
            variant="outlined"
            onClick={() => setUploadedFiles([])}
            disabled={isUploading}
          >
            Clear All
          </Button>
          <Tooltip 
            title={!currentExamId ? "Please configure and save exam settings first" : ""}
            arrow
          >
            <span>
              <Button
                variant="contained"
                onClick={startProcessing}
                disabled={isUploading || !currentExamId}
                sx={{ ml: 'auto' }}
              >
            {isUploading ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TailSpin color="#fff" height={20} width={20} />
                Processing...
              </Box>
            ) : (
              'Start Processing'
            )}
              </Button>
            </span>
          </Tooltip>
        </Box>
      )}

      {/* Exam Settings Dialog */}
      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Configure Exam Settings</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Exam Name"
                value={examSettings.examName}
                onChange={(e) =>
                  setExamSettings({ ...examSettings, examName: e.target.value })
                }
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Course Name"
                value={examSettings.courseName}
                onChange={(e) =>
                  setExamSettings({ ...examSettings, courseName: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Instructor Name"
                value={examSettings.instructor}
                onChange={(e) =>
                  setExamSettings({ ...examSettings, instructor: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Due Date"
                type="date"
                value={examSettings.dueDate}
                onChange={(e) =>
                  setExamSettings({ ...examSettings, dueDate: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Grading Rubric</InputLabel>
                <Select
                  value={examSettings.gradingRubric}
                  onChange={(e) =>
                    setExamSettings({ ...examSettings, gradingRubric: e.target.value })
                  }
                  label="Grading Rubric"
                >
                  <MenuItem value="standard">Standard (A-F)</MenuItem>
                  <MenuItem value="percentage">Percentage (0-100)</MenuItem>
                  <MenuItem value="passfail">Pass/Fail</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsOpen(false)}>Cancel</Button>
          <Button onClick={handleSettingsSave} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UploadExam;
