package com.rms.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI restaurantRmsOpenApi() {
        return new OpenAPI()
            .info(new Info()
                .title("Restaurant Table Reservation & Menu Management API")
                .version("1.0.0")
                .description(
                    "RESTful API for managing menu categories, menu items, dining tables, "
                        + "customers, reservations, real-time table availability, and dashboard metrics "
                        + "for a single restaurant location."
                )
                .contact(new Contact().name("RMS Engineering Team")));
    }
}
