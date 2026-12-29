import React, { useState } from 'react';
import ImageUpload from './components/ImageUpload';
import ImageGallery from './components/ImageGallery';
import './App.css';

function App() {
  const [refreshGallery, setRefreshGallery] = useState(0);

  const handleImageUploaded = () => {
    setRefreshGallery(refreshGallery + 1);
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>📸 Photo Upload App</h1>
        <p>Upload and manage your images with Cloudinary</p>
      </header>
      <main className="app-main">
        <div className="container">
          <ImageUpload onImageUploaded={handleImageUploaded} />
          <ImageGallery refreshTrigger={refreshGallery} />
        </div>
      </main>
      <footer className="app-footer">
        <p>&copy; 2024 Photo Upload App. Powered by Cloudinary.</p>
      </footer>
    </div>
  );
}

export default App;
