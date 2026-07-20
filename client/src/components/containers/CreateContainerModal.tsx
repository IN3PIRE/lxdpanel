import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  CubeIcon,
  CpuChipIcon,
  CircleStackIcon,
  ServerStackIcon,
} from '@heroicons/react/24/outline';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useContainers } from '@/hooks/useContainers';

interface CreateContainerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const predefinedImages = [
  'ubuntu-lxde',
  'debian-lxde',
  'ubuntu-mate',
  'debian-xfce',
  'alpine-lxde',
  'arch-lxde',
];

export default function CreateContainerModal({ isOpen, onClose }: CreateContainerModalProps) {
  const { createContainer } = useContainers();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    image: 'ubuntu-lxde',
    cpu: 1,
    memory: 512,
    disk: 10,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Container name is required';
    } else if (!/^[a-zA-Z0-9_-]+$/.test(formData.name)) {
      newErrors.name = 'Name must only contain letters, numbers, hyphens, and underscores';
    } else if (formData.name.length < 3 || formData.name.length > 64) {
      newErrors.name = 'Name must be between 3 and 64 characters';
    }

    if (!formData.image) {
      newErrors.image = 'Image is required';
    }

    if (formData.cpu < 1 || formData.cpu > 8) {
      newErrors.cpu = 'CPU must be between 1 and 8 cores';
    }

    if (formData.memory < 512 || formData.memory > 16384) {
      newErrors.memory = 'Memory must be between 512 MB and 16384 MB';
    }

    if (formData.disk < 5 || formData.disk > 100) {
      newErrors.disk = 'Disk must be between 5 GB and 100 GB';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await createContainer(formData);
      toast.success('Container created successfully');
      onClose();
      setFormData({
        name: '',
        image: 'ubuntu-lxde',
        cpu: 1,
        memory: 512,
        disk: 10,
      });
      setErrors({});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create container';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Container"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} isLoading={isLoading} leftIcon={<CubeIcon className="w-4 h-4" />}>
            Create Container
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Container Name"
          placeholder="my-container"
          value={formData.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={errors.name}
          icon={<ServerStackIcon className="w-4 h-4" />}
        />

        <div>
          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
            Image
          </label>
          <div className="grid grid-cols-2 gap-2">
            {predefinedImages.map((image) => (
              <button
                key={image}
                type="button"
                onClick={() => updateField('image', image)}
                className={`px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors text-left ${
                  formData.image === image
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 text-primary-700 dark:text-primary-300'
                    : 'bg-white dark:bg-surface-800 border-surface-300 dark:border-surface-600 text-surface-700 dark:text-surface-300 hover:border-surface-400 dark:hover:border-surface-500'
                }`}
              >
                {image}
              </button>
            ))}
          </div>
          {errors.image && (
            <p className="mt-1.5 text-sm text-red-500">{errors.image}</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              CPU Cores
            </label>
            <div className="relative">
              <CpuChipIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                type="number"
                min={1}
                max={8}
                value={formData.cpu}
                onChange={(e) => updateField('cpu', parseInt(e.target.value) || 1)}
                className="block w-full rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 pl-10 pr-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
              />
            </div>
            {errors.cpu && <p className="mt-1 text-xs text-red-500">{errors.cpu}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Memory (MB)
            </label>
            <div className="relative">
              <CircleStackIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                type="number"
                min={512}
                max={16384}
                step={512}
                value={formData.memory}
                onChange={(e) => updateField('memory', parseInt(e.target.value) || 512)}
                className="block w-full rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 pl-10 pr-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
              />
            </div>
            {errors.memory && <p className="mt-1 text-xs text-red-500">{errors.memory}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Disk (GB)
            </label>
            <div className="relative">
              <CircleStackIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                type="number"
                min={5}
                max={100}
                value={formData.disk}
                onChange={(e) => updateField('disk', parseInt(e.target.value) || 10)}
                className="block w-full rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 pl-10 pr-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
              />
            </div>
            {errors.disk && <p className="mt-1 text-xs text-red-500">{errors.disk}</p>}
          </div>
        </div>
      </form>
    </Modal>
  );
}
