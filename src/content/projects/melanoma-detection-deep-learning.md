---
title: "Melanoma detection"
kind: models
order: 12
line: "Classify dermoscopic images, and show clinicians which part of the image decided it."
result: "A PyTorch classifier for dermoscopic images of melanoma, with accuracy up 11% on imbalanced data."
headline: "Accuracy up 11%, with 93% precision"
where: "Australian Institute of Health Innovation"
employer: aihi
tools: ["PyTorch", "Grad-CAM", "NCI Gadi HPC"]
stack: ["python-ml-dl"]
themes: ["technical-ai-ml"]
roles: ["data-scientist"]
outcomes: ["Accuracy up 11% on imbalanced data", "93% precision", "Convergence time cut by 25%", "15,000+ images, at 88% GPU utilisation"]
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation and on NCI’s Gadi supercomputer." }
---

I built and evaluated a PyTorch model that classifies dermoscopic images of melanoma. Domain-specific transformations, such as rotational invariance and noise reduction, improved how well it generalised and lifted accuracy by 11% on imbalanced data.

StepLR learning-rate scheduling cut convergence time by 25% while precision held at 93%.

I evaluated it over more than 50 epochs, reported AUC-ROC and F1, and processed over 15,000 high-resolution images on NCI Gadi at 88% GPU utilisation. Grad-CAM maps let clinicians inspect the regions behind each decision.
