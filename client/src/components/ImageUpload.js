import React, { useState } from 'react';
import axios from 'axios';
import './ImageUpload.css';

const ImageUpload = ({ onImageUploaded }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
    setUploadMessage('');
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setUploadMessage('Please select an image first');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('image', selectedFile);

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'https://photo-upload-app-d6pf.onrender.com/api';
      const response = await axios.post(`${apiUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUploadMessage('Image uploaded successfully!');
      setSelectedFile(null);
      document.getElementById('fileInput').value = '';
      onImageUploaded(response.data.image);
    } catch (error) {
      setUploadMessage('Error uploading image: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-container">
      <h2>Upload Image</h2>
      <form onSubmit={handleUpload}>
        <div className="file-input-wrapper">
          <input
            id="fileInput"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
          />
          <label htmlFor="fileInput" className="file-label">
            {selectedFile ? selectedFile.name : 'Choose an image...'}
          </label>
        </div>
        <button type="submit" disabled={uploading} className="upload-btn">
          {uploading ? 'Uploading...' : 'Upload Image'}
        </button>
      </form>
      {uploadMessage && (
        <p className={uploadMessage.includes('Error') ? 'error' : 'success'}>
          {uploadMessage}
        </p>
      )}
    </div>
  );
};

export default ImageUpload;
