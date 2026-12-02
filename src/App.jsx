import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "https://movies-backend-wtot.onrender.com/api/movies";

const EMPTY_FORM = {
  title: "",
  director: "",
  year: new Date().getFullYear(),
  genre: "Sci-Fi",
  rating: 8.0,
  description: "",
  posterUrl: "",
};

export default function App() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");

  // Стан для форми додавання / редагування
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // 1. Завантаження всіх фільмів (GET)
  const fetchMovies = async () => {
    try {
      setLoading(true);
      const res = await axios.get(API_URL);
      setMovies(res.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Не вдалося завантажити фільми. Перевір, чи запущений сервер на Render.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies();
  }, []);

  // Відкрити модальне вікно для нового фільму
  const openAddModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  // Відкрити модальне вікно для редагування існуючого фільму
  const openEditModal = (movie) => {
    setEditingId(movie._id);
    setFormData({
      title: movie.title || "",
      director: movie.director || "",
      year: movie.year || 2024,
      genre: movie.genre || "General",
      rating: movie.rating ?? 0,
      description: movie.description || "",
      posterUrl: movie.posterUrl || "",
    });
    setIsModalOpen(true);
  };

  // 2. Збереження фільму: створення (POST) або оновлення (PUT)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      ...formData,
      year: Number(formData.year),
      rating: Number(formData.rating),
    };

    try {
      if (editingId) {
        const res = await axios.put(`${API_URL}/${editingId}`, payload);
        setMovies((prev) =>
          prev.map((m) => (m._id === editingId ? res.data : m))
        );
      } else {
        const res = await axios.post(API_URL, payload);
        setMovies((prev) => [res.data, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || "Помилка збереження фільму");
    } finally {
      setSubmitting(false);
    }
  };

  // 3. Видалення фільму (DELETE)
  const handleDelete = async (id, title) => {
    if (!window.confirm(`Видалити фільм "${title}"?`)) return;

    try {
      await axios.delete(`${API_URL}/${id}`);
      setMovies((prev) => prev.filter((m) => m._id !== id));
    } catch (err) {
      alert("Не вдалося видалити фільм");
    }
  };

  // Отримуємо список унікальних жанрів для фільтрації
  const genres = ["All", ...new Set(movies.map((m) => m.genre).filter(Boolean))];

  // Фільтруємо фільми за пошуком та жанром
  const filteredMovies = movies.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      (m.director && m.director.toLowerCase().includes(search.toLowerCase()));
    const matchesGenre = selectedGenre === "All" || m.genre === selectedGenre;
    return matchesSearch && matchesGenre;
  });

  return (
    <div className="app">
      {/* Шапка сайту */}
      <header className="navbar">
        <div className="container nav-content">
          <div className="logo">
            <span className="logo-icon">🎬</span>
            <h1>Cine<span>Vault</span></h1>
          </div>
          <button className="btn-primary" onClick={openAddModal}>
            + Додати фільм
          </button>
        </div>
      </header>

      {/* Головний блок */}
      <main className="container">
        {/* Панель пошуку та фільтрів */}
        <section className="controls">
          <input
            type="text"
            className="search-input"
            placeholder="Пошук за назвою або режисером..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="genre-pills">
            {genres.map((genre) => (
              <button
                key={genre}
                className={`pill ${selectedGenre === genre ? "active" : ""}`}
                onClick={() => setSelectedGenre(genre)}
              >
                {genre}
              </button>
            ))}
          </div>
        </section>

        {/* Стан завантаження або помилки */}
        {loading && (
          <div className="status-box">
            <div className="spinner"></div>
            <p>Завантаження колекції фільмів (перший запит до Render може тривати ~30 сек)...</p>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        {/* Сітка карток фільмів */}
        {!loading && !error && (
          <>
            {filteredMovies.length === 0 ? (
              <div className="status-box">
                <p>Фільмів за вашим запитом не знайдено.</p>
              </div>
            ) : (
              <div className="movies-grid">
                {filteredMovies.map((movie) => (
                  <article className="movie-card" key={movie._id}>
                    <div className="poster-wrapper">
                      <img
                        src={
                          movie.posterUrl ||
                          "https://placehold.co/500x750/1a1d29/ffffff?text=No+Poster"
                        }
                        alt={movie.title}
                        onError={(e) => {
                          e.target.src =
                            "https://placehold.co/500x750/1a1d29/ffffff?text=No+Poster";
                        }}
                      />
                      <span className="rating-badge">★ {movie.rating}</span>
                      <span className="genre-badge">{movie.genre}</span>
                    </div>

                    <div className="card-body">
                      <div className="card-header">
                        <h3>{movie.title}</h3>
                        <span className="year">{movie.year}</span>
                      </div>
                      <p className="director">Режисер: {movie.director}</p>
                      <p className="description">
                        {movie.description || "Опис відсутній."}
                      </p>

                      <div className="card-actions">
                        <button
                          className="btn-edit"
                          onClick={() => openEditModal(movie)}
                        >
                          Редагувати
                        </button>
                        <button
                          className="btn-delete"
                          onClick={() => handleDelete(movie._id, movie.title)}
                        >
                          Видалити
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Модальне вікно створення / редагування */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? "Редагувати фільм" : "Новий фільм"}</h2>
              <button className="close-btn" onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="movie-form">
              <label>
                Назва фільму *
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Наприклад: Inception"
                />
              </label>

              <div className="form-row">
                <label>
                  Режисер
                  <input
                    type="text"
                    value={formData.director}
                    onChange={(e) =>
                      setFormData({ ...formData, director: e.target.value })
                    }
                    placeholder="Christopher Nolan"
                  />
                </label>

                <label>
                  Жанр
                  <input
                    type="text"
                    value={formData.genre}
                    onChange={(e) =>
                      setFormData({ ...formData, genre: e.target.value })
                    }
                    placeholder="Sci-Fi"
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Рік випуску *
                  <input
                    type="number"
                    required
                    min="1888"
                    max="2030"
                    value={formData.year}
                    onChange={(e) =>
                      setFormData({ ...formData, year: e.target.value })
                    }
                  />
                </label>

                <label>
                  Рейтинг (0 - 10)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={formData.rating}
                    onChange={(e) =>
                      setFormData({ ...formData, rating: e.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                URL постера (картинки)
                <input
                  type="url"
                  value={formData.posterUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, posterUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </label>

              <label>
                Опис
                <textarea
                  rows="3"
                  maxLength="500"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Короткий сюжет фільму..."
                />
              </label>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Збереження..." : "Зберегти"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}