import { useEffect, useRef, useState } from 'react';

import {
    UploadCloud,
    ImagePlus,
    X,
    Star
} from 'lucide-react';

import { getImageUrl } from '../utils/imageUrl';

import '../styles/ImageUploader.css';

function ImageUploader({
    files = [],
    onChange,
    disabled = false
}) {
    const inputRef = useRef(null);

    const [previews, setPreviews] = useState([]);
    const [error, setError] = useState('');
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        const objectUrls = [];

        const urls = files.map(file => {
            if (typeof file === 'string') {
                return getImageUrl(file);
            }

            const url = URL.createObjectURL(file);

            objectUrls.push(url);

            return url;
        });

        setPreviews(urls);

        return () => {
            objectUrls.forEach(url =>
                URL.revokeObjectURL(url)
            );
        };

    }, [files]);

    const addFiles = (selectedFiles) => {
        if (disabled) return;

        setError('');

        const incomingFiles = Array.from(selectedFiles);

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (files.length + incomingFiles.length > 5) {
            setError(
                'You can upload a maximum of 5 images.'
            );
            return;
        }

        for (const file of incomingFiles) {

            if (!allowedTypes.includes(file.type)) {
                setError(
                    'Only JPG, PNG and WEBP images are allowed.'
                );
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                setError(
                    'Each image must be 5 MB or smaller.'
                );
                return;
            }
        }

        onChange([...files, ...incomingFiles]);
    };

    const removeImage = (index) => {
        if (disabled) return;

        onChange(
            files.filter((_, i) => i !== index)
        );

        setError('');
    };

    const setCoverImage = (index) => {
        if (disabled || index === 0) return;

        const updatedFiles = [...files];

        const [selectedImage] =
            updatedFiles.splice(index, 1);

        updatedFiles.unshift(selectedImage);

        onChange(updatedFiles);
    };

    const handleDrop = (event) => {
        event.preventDefault();

        setDragging(false);

        addFiles(event.dataTransfer.files);
    };

    const getFileName = (file) => {
        if (typeof file === 'string') {
            return file.split('/').pop();
        }

        return file.name;
    };

    return (
        <div className="image-uploader">

            <div
                className={`upload-dropzone ${
                    dragging ? 'upload-dragging' : ''
                }`}
                onDragOver={(event) => {
                    event.preventDefault();

                    if (!disabled) {
                        setDragging(true);
                    }
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
            >

                <div className="upload-cloud-icon">
                    <UploadCloud size={38} />
                </div>

                <h3>Drag and drop your images here</h3>

                <p>or browse files from your computer</p>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    hidden
                    disabled={disabled}
                    onChange={(event) => {
                        addFiles(event.target.files);

                        event.target.value = '';
                    }}
                />

                <button
                    type="button"
                    className="upload-select-button"
                    disabled={
                        disabled || files.length >= 5
                    }
                    onClick={() =>
                        inputRef.current?.click()
                    }
                >
                    <ImagePlus size={19} />

                    Select Images
                </button>

                <small>
                    JPG, PNG, WEBP · Maximum 5 MB per image
                </small>

            </div>

            {error && (
                <div
                    className="upload-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <div className="upload-count">
                {files.length} / 5 images selected
            </div>

            {files.length > 0 && (

                <div className="upload-preview-grid">

                    {files.map((file, index) => (

                        <div
                            className="upload-preview-card"
                            key={`${getFileName(file)}-${index}`}
                        >

                            <img
                                src={previews[index]}
                                alt={getFileName(file)}
                            />

                            {index === 0 && (
                                <span className="upload-cover-label">
                                    Cover photo
                                </span>
                            )}

                            <button
                                type="button"
                                className="upload-remove-button"
                                disabled={disabled}
                                aria-label={`Remove ${getFileName(file)}`}
                                onClick={() =>
                                    removeImage(index)
                                }
                            >
                                <X size={17} />
                            </button>

                            <div className="upload-file-name">
                                {getFileName(file)}
                            </div>

                            <div className="upload-image-status">

                                {typeof file === 'string'
                                    ? 'Existing photo'
                                    : 'New photo'}

                            </div>

                            <button
                                type="button"
                                className={
                                    `upload-set-cover ${
                                        index === 0
                                            ? 'upload-cover-active'
                                            : ''
                                    }`
                                }
                                disabled={
                                    disabled || index === 0
                                }
                                onClick={() =>
                                    setCoverImage(index)
                                }
                            >

                                <Star size={15} />

                                {index === 0
                                    ? 'Current cover'
                                    : 'Set as cover'}

                            </button>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}

export default ImageUploader;