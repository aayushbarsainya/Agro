
from sqlalchemy import create_engine, text
import sys
import os

# Add parent directory to path to import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SQLALCHEMY_DATABASE_URL

def update_schema():
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
    with engine.connect() as connection:
        try:
            # Add crops column to farms table
            print("Adding 'crops' column to 'farms' table...")
            connection.execute(text("ALTER TABLE farms ADD COLUMN IF NOT EXISTS crops VARCHAR;"))
            print("Successfully added 'crops' column.")
            
            # Commit the transaction
            connection.commit()
            
        except Exception as e:
            print(f"Error updating schema: {e}")

if __name__ == "__main__":
    update_schema()
