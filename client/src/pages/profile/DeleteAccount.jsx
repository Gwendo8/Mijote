import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import Champ from '../../components/ui/Champ.jsx';
import DialogueConfirmation from '../../components/ui/DialogueConfirmation.jsx';
import { useDeleteAccount } from '../../hooks/me/useDeleteAccount.js';
import { deleteAccountSchema } from '../../schemas/auth.js';
import { validate } from '../../utils/validate.js';
import Ligne from './Ligne.jsx';

// Ligne rouge « Supprimer mon compte » (dans la liste de Mon compte), puis une fenêtre qui demande le mot de passe.
export default function DeleteAccount() {
  const navigate = useNavigate();
  const del = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  function close() {
    setOpen(false);
    setPassword('');
    setError(null);
    del.reset();
  }

  async function confirm() {
    const result = validate(deleteAccountSchema, { password });
    if (result.errors) {
      setError(result.errors.password);
      return;
    }
    setError(null);
    const outcome = await del.run(password);
    if (outcome.ok) navigate('/connexion', { replace: true });
  }

  return (
    <>
      <Ligne
        icone={Trash2}
        libelle="Supprimer mon compte"
        rouge
        chevron={false}
        onClick={() => setOpen(true)}
      />
      {open && (
        <DialogueConfirmation
          titre="Supprimer le compte"
          message="Cette action est définitive. Saisis ton mot de passe pour confirmer."
          confirmLabel="Supprimer mon compte et tout ce qu’il contient"
          pending={del.pending}
          error={error ?? del.error}
          onConfirm={confirm}
          onCancel={close}
        >
          <Champ
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </DialogueConfirmation>
      )}
    </>
  );
}
