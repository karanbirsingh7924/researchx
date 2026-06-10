import os
from sqlalchemy import create_engine, Column, String, Integer, DateTime, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# Update database URL for production/development
DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///./research.db')

# Fix Render PostgreSQL URL
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Configure SQLAlchemy - use pool options only for PostgreSQL
if DATABASE_URL.startswith("postgresql://"):
    try:
        engine = create_engine(
            DATABASE_URL,
            pool_size=5,
            max_overflow=10,
            pool_timeout=30,
            pool_recycle=1800,
            echo=False
        )
        # Test the connection
        with engine.connect() as conn:
            pass
        print(f"[DB] Connected to PostgreSQL")
    except Exception as e:
        print(f"[DB] PostgreSQL connection failed: {e}")
        print(f"[DB] Falling back to local SQLite database")
        DATABASE_URL = 'sqlite:///./research.db'
        engine = create_engine(DATABASE_URL, echo=False)
else:
    engine = create_engine(DATABASE_URL, echo=False)
    print(f"[DB] Using SQLite database")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Research(Base):
    __tablename__ = "researches"

    id = Column(Integer, primary_key=True, index=True)
    query = Column(String, index=True)
    papers = Column(JSON)  # Store papers as JSON
    synopsis = Column(JSON)  # Store synopsis as JSON
    csv_path = Column(String)
    docx_path = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

# Create tables
Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close() 
        
    
