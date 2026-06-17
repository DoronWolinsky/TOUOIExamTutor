import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { getCourse, getMaterials, saveMaterials } from '../storage/firestore';
import { bucket } from '../firebase/admin';
import { config } from '../config';
import type { CourseMaterials, UploadedFile } from '../types';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploads.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    if (config.uploads.allowedMimeTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`Unsupported file type: ${file.mimetype}`));
  },
});

router.get('/:courseId/materials', async (req, res) => {
  try {
    const course = await getCourse(req.params.courseId);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    const materials = await getMaterials(req.params.courseId);
    res.json({
      success: true,
      data: materials ?? {
        courseId: req.params.courseId,
        topicsText: '', mainStudyMaterialText: '', previousExamsText: '',
        solutionsText: '', homeworkText: '', videoLinks: [], uploadedFiles: [],
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch materials' });
  }
});

router.put('/:courseId/materials', async (req, res) => {
  try {
    const course = await getCourse(req.params.courseId);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }

    const existing = await getMaterials(req.params.courseId);
    const updated: CourseMaterials = {
      courseId: req.params.courseId,
      topicsText: req.body.topicsText ?? existing?.topicsText ?? '',
      mainStudyMaterialText: req.body.mainStudyMaterialText ?? existing?.mainStudyMaterialText ?? '',
      previousExamsText: req.body.previousExamsText ?? existing?.previousExamsText ?? '',
      solutionsText: req.body.solutionsText ?? existing?.solutionsText ?? '',
      homeworkText: req.body.homeworkText ?? existing?.homeworkText ?? '',
      videoLinks: req.body.videoLinks ?? existing?.videoLinks ?? [],
      uploadedFiles: existing?.uploadedFiles ?? [],
      updatedAt: new Date().toISOString(),
    };
    await saveMaterials(updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to save materials' });
  }
});

router.post('/:courseId/materials/upload', upload.single('file'), async (req, res) => {
  try {
    const course = await getCourse(req.params.courseId);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!req.file) { res.status(400).json({ success: false, error: 'No file uploaded' }); return; }

    const fileId = uuidv4();
    const storagePath = `uploads/${req.user!.uid}/${req.params.courseId}/${fileId}_${req.file.originalname}`;

    const fileRef = bucket.file(storagePath);
    await fileRef.save(req.file.buffer, { contentType: req.file.mimetype });

    // TODO: replace placeholder with real PDF parsing (install pdf-parse)
    const parsedText = '[PDF uploaded to Firebase Storage. Text extraction coming soon — please also paste the text content in the text area below.]';

    const uploadedFile: UploadedFile = {
      id: fileId,
      originalName: req.file.originalname,
      storagePath,
      category: req.body.category || 'mainStudyMaterial',
      parsedText,
      uploadedAt: new Date().toISOString(),
    };

    const existing = await getMaterials(req.params.courseId);
    await saveMaterials({
      ...(existing ?? {
        courseId: req.params.courseId,
        topicsText: '', mainStudyMaterialText: '', previousExamsText: '',
        solutionsText: '', homeworkText: '', videoLinks: [],
      }),
      courseId: req.params.courseId,
      uploadedFiles: [...(existing?.uploadedFiles ?? []), uploadedFile],
      updatedAt: new Date().toISOString(),
    } as CourseMaterials);

    res.json({ success: true, data: uploadedFile });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ success: false, error: 'File upload failed' });
  }
});

export default router;
