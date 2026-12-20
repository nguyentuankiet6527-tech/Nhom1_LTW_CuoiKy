import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Edit2, EyeOff, MessageSquare } from 'lucide-react';
import StarRating from './StarRating';
import Textarea from '../ui/Textarea';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import useAuth from '../../hooks/useAuth';
import { formatDate } from '../../utils/formatters';
import { validateReviewForm } from '../../utils/validators';

const ReviewSection = ({
  reviews = [],
  canReview = false,
  onCreate,
  onUpdate,
  onDelete,
  submitting = false,
}) => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const myReview = useMemo(
    () => (user ? reviews.find((r) => r.user?._id === user._id) : null),
    [reviews, user]
  );

  const handleStartEdit = (rev) => {
    setEditingId(rev._id);
    setRating(rev.rating);
    setComment(rev.comment);
    setErrors({});
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setRating(5);
    setComment('');
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateReviewForm({ rating, comment });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (editingId) {
      const ok = await onUpdate(editingId, { rating, comment: comment.trim() });
      if (ok) handleCancelEdit();
    } else {
      const ok = await onCreate({ rating, comment: comment.trim() });
      if (ok) {
        setRating(5);
        setComment('');
        setErrors({});
      }
    }
  };

  const showForm = canReview && isAuthenticated && (!myReview || editingId);

  return (
    <section
      aria-labelledby="reviews-heading"
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-5 flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-brand-600" aria-hidden="true" />
        <h2 id="reviews-heading" className="text-xl font-bold text-stone-900 dark:text-white">
          Đánh giá & Bình luận ({reviews.length})
        </h2>
      </div>

      {!isAuthenticated && canReview && (
        <div className="mb-6 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600 dark:bg-slate-800/60 dark:text-slate-300">
          Vui lòng{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            đăng nhập
          </Link>{' '}
          để đánh giá và chia sẻ cảm nhận về món ăn này.
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 space-y-4 rounded-xl border border-brand-200 bg-brand-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/50"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-stone-800 dark:text-slate-100">
              {editingId ? 'Chỉnh sửa đánh giá của bạn' : 'Gửi đánh giá của bạn'}
            </span>
            <StarRating value={rating} onChange={setRating} size="lg" />
          </div>
          {errors.rating && <p className="text-xs text-red-600">{errors.rating}</p>}

          <Textarea
            id="review-comment"
            name="comment"
            label="Bình luận"
            rows={3}
            maxLength={800}
            placeholder="Món ăn thế nào? Bạn có mẹo gì muốn chia sẻ?"
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (errors.comment) setErrors((prev) => ({ ...prev, comment: '' }));
            }}
            error={errors.comment}
          />
          <p className="text-right text-xs text-stone-400 dark:text-slate-500">
            {comment.length}/800 ký tự
          </p>

          <div className="flex items-center justify-end gap-2">
            {editingId && (
              <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                Hủy
              </Button>
            )}
            <Button type="submit" size="sm" loading={submitting}>
              {editingId ? 'Lưu chỉnh sửa' : 'Gửi đánh giá'}
            </Button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone-500 dark:text-slate-400">
          Chưa có đánh giá nào cho công thức này. Hãy là người đầu tiên chia sẻ cảm nhận!
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 dark:divide-slate-800">
          {reviews.map((rev) => {
            const isOwn = user && rev.user?._id === user._id;
            return (
              <li key={rev._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-900 dark:text-white">
                        {rev.user?.name || 'Người dùng'}
                      </span>
                      <StarRating value={rev.rating} size="sm" readonly />
                      <span className="text-xs text-stone-400">
                        {formatDate(rev.createdAt)}
                      </span>
                      {rev.isHidden && (
                        <Badge variant="danger">
                          <EyeOff className="h-3 w-3" /> Đã ẩn
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-slate-300">
                      {rev.comment}
                    </p>
                  </div>

                  {(isOwn || isAdmin) && (
                    <div className="flex shrink-0 items-center gap-1">
                      {isOwn && !rev.isHidden && (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(rev)}
                          aria-label="Sửa bình luận"
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(rev._id)}
                        aria-label="Xóa bình luận"
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ReviewSection;