import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ImageGallery.css';

const ImageGallery = ({ refreshTrigger }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchImages();
  }, [refreshTrigger]);

  const fetchImages = async () => {
    setLoading(true);
    setError('');
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'https://photo-upload-app-d6pf.onrender.com/api';
      const response = await axios.get(`${apiUrl}/images`);
      setImages(response.data.images || []);
    } catch (error) {
      setError('Error fetching images: ' + error.message);
      setImages([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (imageId) => {
    if (window.confirm('Are you sure you want to delete this image?')) {
      try {
        const apiUrl = process.env.REACT_APP_API_URL || 'https://photo-upload-app-d6pf.onrender.com/api';
        await axios.delete(`${apiUrl}/images/${imageId}`);
        setImages(images.filter((img) => img.id !== imageId));
      } catch (error) {
        setError('Error deleting image: ' + error.message);
      }
    }
  };

  const handleDownload = async (imageUrl, filename) => {
    try {
      // Fetch the image as a blob
      const response = await axios.get(imageUrl, {
        responseType: 'blob'
      });
      
      // Create a blob URL
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      
      // Create a temporary link and click it
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'image.jpg';
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      
      alert('✅ Image downloaded successfully!');
    } catch (error) {
      console.error('Download error:', error);
      alert('❌ Error downloading image. Try right-click → Save image as...');
    }
  };

  if (loading) {
    return <div className="gallery-container"><p>Loading images...</p></div>;
  }

  return (
    <div className="gallery-container">
      <h2>Image Gallery</h2>
      {error && <p className="error">{error}</p>}
      {images.length === 0 ? (
        <p className="no-images">No images uploaded yet. Upload your first image!</p>
      ) : (
        <div className="gallery-grid">
          {images.map((image) => (
            <div key={image.id} className="gallery-item">
              <img src={image.url} alt={image.filename} />
              <div className="image-info">
                <p className="image-date">
                  {new Date(image.uploadedAt).toLocaleDateString()}
                </p>
                <div className="button-group">
                  <button
                    onClick={() => handleDownload(image.url, image.filename)}
                    className="download-btn"
                  >
                    ⬇️ Download
                  </button>
                  <button
                    onClick={() => handleDelete(image.id)}
                    className="delete-btn"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <button onClick={fetchImages} className="refresh-btn">
        Refresh Gallery
      </button>
    </div>
  );
};

export default ImageGallery;
