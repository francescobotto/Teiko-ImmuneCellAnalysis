setup:
	@echo "Installing Python dependencies..."
	pip3 install -r requirements.txt
	@echo "Installing Frontend dependencies..."
	cd frontend && npm install

pipeline:
	@echo "Part 1: Initializing database and loading data..."
	python3 load_data.py
	@echo "Part 2-4: Executing analysis and generating tables/plots..."
	python3 analysis.py

dashboard:
	@echo "Starting FastAPI Backend and React Frontend..."
	@echo "Press Ctrl+C to stop both servers."
	(python3 api.py & cd frontend && npm run dev)
