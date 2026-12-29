import React, { useState } from 'react';
import axios from 'axios';
import './ImageUpload.css';

const ImageUpload = ({ onImageUploaded }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const handleFileChange = (e) => {
    setSelectedFiles(Array.from(e.target.files));
    setUploadMessage('');
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (selectedFiles.length === 0) {
      setUploadMessage('Please select at least one image');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    
    // Add all selected files to formData
    selectedFiles.forEach((file, index) => {
      formData.append('images', file);
    });

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'https://photo-upload-app-d6pf.onrender.com/api';
      const response = await axios.post(`${apiUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const count = response.data.total || selectedFiles.length;
      setUploadMessage(`✅ Successfully uploaded ${count} image(s)!`);
      
      // Notify parent component about all uploaded images
      if (response.data.images && Array.isArray(response.data.images)) {
        response.data.images.forEach(image => onImageUploaded(image));
      }
      
      setSelectedFiles([]);
      document.getElementById('fileInput').value = '';
    } catch (error) {
      setUploadMessage('❌ Error uploading images: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-container">
      <h2>Upload Images</h2>
      <p className="upload-hint">Select one or multiple images at once</p>
      <form onSubmit={handleUpload}>
        <div className="file-input-wrapper">
          <input
            id="fileInput"
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            disabled={uploading}
          />
          <label htmlFor="fileInput" className="file-label">
            {selectedFiles.length > 0 
              ? `${selectedFiles.length} image(s) selected` 
              : 'Choose images... (or drag & drop)'}
          </label>
        </div>
        
        {selectedFiles.length > 0 && (
          <div className="file-list">
            <p className="file-count">Selected files:</p>
            <ul>
              {selectedFiles.map((file, index) => (
                <li key={index}>{file.name} ({(file.size / 1024 / 1024).toFixed(2)}MB)</li>
              ))}
            </ul>
          </div>
        )}

        <button type="submit" disabled={uploading || selectedFiles.length === 0} className="upload-btn">
          {uploading ? 'Uploading...' : `Upload ${selectedFiles.length > 0 ? selectedFiles.length : ''} Image(s)`}
        </button>
      </form>
      {uploadMessage && (
        <p className={uploadMessage.includes('❌') ? 'error' : 'success'}>
          {uploadMessage}
        </p>
      )}
    </div>
  );
};

export default ImageUpload;
