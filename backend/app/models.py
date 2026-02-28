from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"

    uid = Column(Integer, primary_key=True, index=True)
    farm_area = Column(Float)
    crop = Column(String)
    long = Column(Float)
    latd = Column(Float)
    soil_type = Column(String)
    weather = Column(String)
    email = Column(String)
    name = Column(String)
    phone = Column(String)

    farm_histories = relationship("FarmHistory", back_populates="user")
    risk_histories = relationship("RiskHistory", back_populates="user")

class DiseaseDescription(Base):
    __tablename__ = "disease_description"

    name = Column(String, primary_key=True)
    description = Column(Text)

class FarmHistory(Base):
    __tablename__ = "farm_history"

    id = Column(Integer, primary_key=True, index=True)
    uid = Column(Integer, ForeignKey("users.uid"))
    crop = Column(String)
    disease = Column(String)
    long = Column(Float)
    lat = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)
    weather = Column(String)
    season = Column(String)
    soil_type = Column(String)
    area = Column(Float)

    user = relationship("User", back_populates="farm_histories")

class RiskHistory(Base):
    __tablename__ = "risk_history"

    id = Column(Integer, primary_key=True, index=True)
    uid = Column(Integer, ForeignKey("users.uid"))
    disease = Column(String)
    crop = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)
    soil_type = Column(String)
    area = Column(Float)

    user = relationship("User", back_populates="risk_histories")

class StaticCondition(Base):
    __tablename__ = "static_conditions"

    id = Column(Integer, primary_key=True, index=True)
    pest_disease = Column(String)
    possible_crop = Column(String)
    soil_type = Column(String)

class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, index=True)
    uid = Column(Integer, ForeignKey("users.uid"), nullable=False)
    author_name = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    likes = relationship("PostLike", back_populates="post", cascade="all, delete-orphan")
    comments = relationship("PostComment", back_populates="post", cascade="all, delete-orphan")

class PostLike(Base):
    __tablename__ = "post_likes"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("community_posts.id"), nullable=False)
    uid = Column(Integer, nullable=False)

    post = relationship("CommunityPost", back_populates="likes")

class PostComment(Base):
    __tablename__ = "post_comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("community_posts.id"), nullable=False)
    uid = Column(Integer, nullable=False)
    author_name = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    post = relationship("CommunityPost", back_populates="comments")
