---
title: "Sparse Random Projection for Medical Image Analysis"
valueLine: "A feature-extraction pipeline that compresses high-dimensional medical imaging while keeping diagnostic signal."
themes: ["technical-ai-ml"]
tools: ["python-ml-dl"]
roles: ["data-scientist", "ai-ml-specialist"]
employer: "aihi"
metrics: ["65% dimensionality reduction", "Feature-extraction time cut by 35% against PCA", "10,000+ images standardised", "Scales to 3D with under 10% code change"]
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation. Presented through explanation." }
order: 5
---

Built a feature-extraction pipeline using Sparse Random Projection to compress three-dimensional medical imaging into interpretable two-dimensional slices, reducing dimensionality by 65% while keeping diagnostically important features. Engineered OpenCV preprocessing, including automated cropping and noise reduction, to standardise quality across more than 10,000 heterogeneous images.

Combined global features (pixel-intensity histograms), local features (texture gradients) and pattern-based features (pixel-difference matrices) to improve interpretability for clinician review. The pipeline scales to full 3D volumetric analysis with under 10% code change, and its sparse matrix operations cut feature-extraction time by 35% against PCA.
