import csv
import os
from contextlib import asynccontextmanager
from pathlib import Path
import httpx
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from psycopg import AsyncConnection
from psycopg.rows import dict_row

from .router import Router
from graph import build_travel_agent
from models import AirportData

load_dotenv()


class Application:
    def __init__(self, airports=None):
        self.app = FastAPI(
            title="TripBuddy AI API",
            description="API for the LangGraph multi-agent travel planner",
            version="1.0.0",
            lifespan=self.lifespan,
        )
        self.airports = airports or []

    def get_database_url(self) -> str:
        url = os.getenv("DATABASE_URL")

        if not url:
            raise ValueError("DATABASE_URL environment variable is not set.")

        if "sslmode" not in url:
            separator = "&" if "?" in url else "?"
            url += f"{separator}sslmode=require"

        return url

    @asynccontextmanager
    async def lifespan(self, app: FastAPI):
        async with await AsyncConnection.connect(
            self.get_database_url(),
            autocommit=True,
            row_factory=dict_row,
        ) as connection:
            checkpointer = AsyncPostgresSaver(connection)
            await checkpointer.setup()

            app.state.airports = self.airports

            async with httpx.AsyncClient(
                timeout=httpx.Timeout(15.0, connect=5.0),
                headers={"User-Agent": "TripBuddy/0.1 (contact: charanavvaru11@gmail.com)"},
            ) as client:
                app.state.http_client = client
                app.state.travel_graph = build_travel_agent(
                    airports=app.state.airports,
                    http_client=app.state.http_client,
                    checkpointer=checkpointer,
                )
                yield

    @classmethod
    def initiating(cls):
        airports = []
        airports_file = Path(__file__).resolve().parents[1] / "airports.csv"
        with open(airports_file, encoding= "utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)

            for row in reader:
                if row["scheduled_service"] != "yes":
                    continue

                if row["type"] not in (
                    "medium_airport",
                    "large_airport"
                ):
                    continue

                iata = row["iata_code"].strip().upper()

                if len(iata) != 3 or not iata.isalpha():
                    continue

                airport = AirportData(
                    iata_code= iata,
                    name= row["name"],
                    city= row["municipality"],
                    country_code= row["iso_country"],
                    latitude= float(row["latitude_deg"]),
                    longitude= float(row["longitude_deg"]),
                    airport_type= row["type"]
                )

                airports.append(airport)

        return cls(airports)

    def initialize_application(self):
        router = Router(self.app)
        router.initialize_routes()

    def run_server(self):
        uvicorn.run(
            self.app,
            host="0.0.0.0",
            port=int(os.getenv("PORT", "8000"))
        )
